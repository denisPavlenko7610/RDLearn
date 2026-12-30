# Луч

Куда попадёт пуля? На какую дверь смотрит игрок? Есть ли под ногами пол? Ответ один: пустить невидимый **луч** и спросить, во что он упёрся.

## Архив Горизонта

Иона искала ключ в тёмном подвале. Сначала руками: нашла кота. Потом ногой: нашла Рена. Потом взяла фонарь и нашла ключ за секунду. Кот и Рен просили больше так не искать.

## Пустить луч

```cpp run
// Crate.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Components/BoxComponent.h"
#include "Crate.generated.h"

UCLASS()
class ACrate : public AActor {
    GENERATED_BODY()

public:
    ACrate() {
        auto* Box = CreateDefaultSubobject<UBoxComponent>(TEXT("Box"));
        Box->SetBoxExtent(FVector(50.f, 50.f, 50.f));
        Box->SetCollisionProfileName(TEXT("BlockAll"));
        RootComponent = Box;
    }
};

// Level.cpp
#include "Crate.h"

void Look(UWorld* World, const FVector& Start, const FVector& Direction) {
    const FVector End = Start + Direction * 1000.f;
    FHitResult Hit;
    if (World->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility)) {
        UE_LOG(LogTemp, Log, TEXT("%s, %.0f см, точка %s"), *Hit.GetActor()->GetName(), Hit.Distance, *Hit.ImpactPoint.ToString());
    } else {
        UE_LOG(LogTemp, Log, TEXT("пусто"));
    }
}

void PlayLevel(UWorld* World) {
    World->SpawnActor<ACrate>(FVector(300.f, 0.f, 0.f));
    World->SpawnActor<ACrate>(FVector(600.f, 0.f, 0.f));
    Look(World, FVector::ZeroVector, FVector::ForwardVector);
    Look(World, FVector::ZeroVector, FVector::UpVector);
}
```

```text output
LogTemp: Crate_0, 250 см, точка X=250.000 Y=0.000 Z=0.000
LogTemp: пусто
```

- Нужны две точки: **откуда** и **докуда**. Направление умножают на дальность.
- **`FHitResult`** заполнит движок: кто, где, как далеко.
- Функция вернёт `true`, если упёрлись. Второй ящик луч не увидел: `Single` это только первый.
- **`ECC_Visibility`** это канал: «что закрывает взгляд».

```fill ue-q-201
Луч на 5 метров вперёд от глаз
---
const FVector End = Eyes + Direction * [[500.f|5.f]];
> Единицы движка это сантиметры. С пятёркой луч не достал бы и до носа.
```

## Не попасть в себя

Луч начинается внутри персонажа и первым делом упрётся в него самого. Себя нужно вычеркнуть.

```cpp run
// Shooter.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "Shooter.generated.h"

UCLASS()
class AShooter : public ACharacter {
    GENERATED_BODY()

public:
    void Look(bool bSkipSelf) {
        const FVector Start = GetActorLocation() - GetActorForwardVector() * 60.f;
        const FVector End = Start + GetActorForwardVector() * 1000.f;
        FCollisionQueryParams Params;
        if (bSkipSelf) Params.AddIgnoredActor(this);
        FHitResult Hit;
        const bool bHit = GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Camera, Params);
        UE_LOG(LogTemp, Log, TEXT("Вижу: %s"), bHit ? *Hit.GetActor()->GetName() : TEXT("никого"));
    }
};

// Level.cpp
#include "Shooter.h"

void PlayLevel(UWorld* World) {
    AShooter* Shooter = World->SpawnActor<AShooter>();
    Shooter->Look(false);
    Shooter->Look(true);
}
```

```text output
LogTemp: Вижу: Shooter_0
LogTemp: Вижу: никого
```

Здесь луч начинается за спиной, как у камеры от третьего лица. **`AddIgnoredActor(this)`** пишут почти всегда.

```quiz ue-q-202
Луч проходит сквозь стеклянную витрину, а должен упираться. Где чинить?
- [ ] Сделать луч толще
- [x] У витрины ответ на этот канал поставить Block
- [ ] Удлинить луч
> Луч это запрос по каналу. Упирается он только в тех, кто на этом канале отвечает Block.
```

## Толстый луч

```pairs ue-q-203
Чем искать
пуля, лазер, взгляд = линия: LineTraceSingleByChannel
удар кулаком, крупный снаряд = шар по пути: SweepSingleByChannel
все, кого задел взрыв = шар на месте: OverlapMultiByChannel
все стены по дороге пули = много попаданий: LineTraceMultiByChannel
> Тонкий луч легко промахивается мимо ручки двери. Для «подобрать предмет» часто берут шар радиусом 10–20 см.
```

```compare unreal
FHitResult Hit;
if (GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility)) { }
=== unity
if (Physics.Raycast(start, direction, out var hit, 10f)) { }
> Направление и дальность отдельно. Каналы заменяют слои, `LayerMask`.
=== godot
ray.force_raycast_update()
if ray.is_colliding(): print(ray.get_collider())
> Узел `RayCast3D` или запрос через `intersect_ray`.
=== roblox
local hit = workspace:Raycast(start, direction * 100)
if hit then print(hit.Instance) end
> Вернёт `nil`, если пусто.
```

```work
Рисуй то, чего не видно
`DrawDebugLine(GetWorld(), Start, End, FColor::Red, false, 2.f)` нарисует луч на две секунды. Половина ошибок «не попадает» видна сразу: луч летит из ног или назад. В готовую игру эти линии не попадают. Ещё удобнее команда `show Collision`.
```

## Что запомнить

- Луч это «откуда» и «докуда», в сантиметрах.
- Себя вычёркивают через `AddIgnoredActor(this)`.
- Канал решает, кто луч остановит.
