import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {openToolkit} from '../../../packages/cpp-kit/toolkit.ts';
import {runHeaderTool} from '../../../packages/unreal-kit/header-tool.ts';
import {engineVersion, openEngine} from '../../../packages/unreal-kit/toolkit.ts';
import {createCpp} from '../src/workers/cpp.ts';

const run = createCpp(await openToolkit(), 'cpp', openEngine);
const header = (body, {name = 'ADoor', parent = 'AActor', before = '', includes = ''} = {}) =>
    `// Door.h\n#pragma once\n#include "CoreMinimal.h"\n#include "GameFramework/Actor.h"\n${includes}#include "Door.generated.h"\n${before}` +
    `UCLASS()\nclass ${name} : public ${parent} {\n    GENERATED_BODY()\npublic:\n${body}\n};\n`;
const level = body => `// Level.cpp\n#include "Door.h"\nvoid PlayLevel(UWorld* World) {\n${body}\n}\n`;

test('the compiled bodies of the model match its sources', async () => {
    const saved = await readFile(new URL('../../../packages/unreal-kit/library/version.txt', import.meta.url), 'utf8');
    assert.equal(saved.trim(), await engineVersion(), 'Run node packages/unreal-kit/library/build.mjs');
});

test('explains mistakes in the marks of a header', () => {
    const parents = new Map([['AActor', 'UObject']]);
    const check = text =>
        runHeaderTool([{name: 'Door.h', text: text.replace('// Door.h\n', '')}], parents).errors.map(
            error => error.message,
        );
    assert.deepEqual(check(header('')), []);
    assert.match(check(header('', {name: 'Door'}))[0], /ADoor/);
    assert.match(check(header('').replace('    GENERATED_BODY()\n', ''))[0], /GENERATED_BODY/);
    assert.match(check(header('UPROPERTY(EditAnyWhere)\nint32 Angle = 0;'))[0], /EditAnywhere/);
    assert.match(check(header('UPROPERTY()\nstd::string Name;'))[0], /std::/);
    const late = header('').replace(
        '#include "Door.generated.h"\n',
        '#include "Door.generated.h"\n#include "TimerManager.h"\n',
    );
    assert.match(check(late)[0], /последним/);
});

test('plays actors, ticks, timers and overlaps in the order of the engine', async () => {
    const body = `
    ADoor() {
        PrimaryActorTick.bCanEverTick = true;
        auto* Box = CreateDefaultSubobject<UBoxComponent>(TEXT("Box"));
        Box->SetBoxExtent(FVector(50.f));
        RootComponent = Box;
    }
    virtual void BeginPlay() override {
        Super::BeginPlay();
        UE_LOG(LogTemp, Log, TEXT("%s begins"), *GetName());
        OnActorBeginOverlap.AddDynamic(this, &ADoor::Touch);
        GetWorldTimerManager().SetTimer(Timer, this, &ADoor::Ring, 0.5f, false);
    }
    virtual void Tick(float DeltaTime) override { Super::Tick(DeltaTime); Passed += DeltaTime; }
    virtual void EndPlay(const EEndPlayReason::Type Reason) override { UE_LOG(LogTemp, Log, TEXT("%.1f s"), Passed); Super::EndPlay(Reason); }
    UFUNCTION() void Touch(AActor* Self, AActor* Other) { UE_LOG(LogTemp, Warning, TEXT("%s meets %s"), *Self->GetName(), *Other->GetName()); }
    void Ring() { UE_LOG(LogTemp, Log, TEXT("ring")); }
    FTimerHandle Timer;
    float Passed = 0.f;`;
    const includes = '#include "Components/BoxComponent.h"\n#include "TimerManager.h"\n';
    const play = `World->SpawnActor<ADoor>();
    ADoor* Second = World->SpawnActor<ADoor>(FVector(500.f, 0.f, 0.f));
    Play(World, 1.f);
    Second->SetActorLocation(FVector(20.f, 0.f, 0.f));
    Second->Destroy();
    Play(World, 1.f);`;
    const {stdout, stderr} = await run(header(body, {includes}) + level(play));
    assert.equal(stderr, '');
    assert.deepEqual(stdout.replaceAll('LogTemp: ', '').trim().split('\n'), [
        'Door_0 begins',
        'Door_1 begins',
        'ring',
        'ring',
        'Warning: Door_1 meets Door_0',
        'Warning: Door_0 meets Door_1',
        '1.0 s',
        '2.0 s',
    ]);
});

test('the garbage collector follows only properties', async () => {
    const body = `
    UPROPERTY() TObjectPtr<UObject> Kept;
    TWeakObjectPtr<UObject> Weak;`;
    const play = `ADoor* Door = World->SpawnActor<ADoor>();
    Door->Kept = NewObject<UObject>(Door);
    Door->Weak = NewObject<UObject>(Door);
    TWeakObjectPtr<UObject> Kept = Door->Kept.Get();
    CollectGarbage(GARBAGE_COLLECTION_KEEPFLAGS);
    UE_LOG(LogTemp, Log, TEXT("%d %d"), Kept.IsValid(), Door->Weak.IsValid());`;
    const {stdout} = await run(header(body) + level(play));
    assert.equal(stdout, 'LogTemp: 1 0\n');
});

test('names the line of the lesson in errors of every kind', async () => {
    const play = 'ADoor* Door = nullptr;\n    Door->Angle = 5;';
    const source = header('    int32 Angle = 0;') + level(play);
    const line = source.split('\n').indexOf('    Door->Angle = 5;') + 1;
    assert.match((await run(source)).stderr, new RegExp(`Строка ${line}: указатель пустой`));

    const broken = await run(source.replace('Door->Angle', 'Door->Angel'));
    assert.equal(broken.outcome, 'compile-error');
    assert.equal(broken.diagnostics[0].line, line);

    const marks = await run(source.replace('GENERATED_BODY()', ''));
    assert.equal(marks.outcome, 'compile-error');
    assert.match(marks.diagnostics[0].message, /GENERATED_BODY/);
});
