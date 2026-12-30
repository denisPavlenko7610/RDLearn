# Касания и столкновения

Дверь открывается, когда подошли. Монета исчезает, когда её коснулись. Для этого в Unreal есть два ответа на встречу: **Block**, то есть «стой», и **Overlap**, «проходи, но я тебя заметил».

## Архив Горизонта

ДЕЛЬТА ОБНЯЛА СТЕНУ. СТЕНА ОТВЕТИЛА «BLOCK». Дельта обняла туман. Туман ответил «OVERLAP» и промолчал. Дельта сделала вывод: стены честнее.

## Зона, которая замечает

```cpp run
// Zone.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Components/BoxComponent.h"
#include "Zone.generated.h"

UCLASS()
class AZone : public AActor {
    GENERATED_BODY()

public:
    AZone() {
        Box = CreateDefaultSubobject<UBoxComponent>(TEXT("Box"));
        Box->SetBoxExtent(FVector(100.f, 100.f, 100.f));
        RootComponent = Box;
    }

protected:
    virtual void BeginPlay() override {
        Super::BeginPlay();
        Box->OnComponentBeginOverlap.AddDynamic(this, &AZone::OnEnter);
        Box->OnComponentEndOverlap.AddDynamic(this, &AZone::OnLeave);
    }

    UFUNCTION()
    void OnEnter(UPrimitiveComponent* Part, AActor* Other, UPrimitiveComponent* OtherPart, int32 Index, bool bFromSweep, const FHitResult& Hit) {
        UE_LOG(LogTemp, Log, TEXT("Вошёл %s"), *Other->GetName());
    }

    UFUNCTION()
    void OnLeave(UPrimitiveComponent* Part, AActor* Other, UPrimitiveComponent* OtherPart, int32 Index) {
        UE_LOG(LogTemp, Log, TEXT("Вышел %s"), *Other->GetName());
    }

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UBoxComponent> Box;
};

// Level.cpp
#include "Zone.h"
#include "GameFramework/Character.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<AZone>(FVector(500.f, 0.f, 0.f));
    ACharacter* Hero = World->SpawnActor<ACharacter>();
    Play(World, 0.1f);
    Hero->SetActorLocation(FVector(450.f, 0.f, 0.f));
    Hero->SetActorLocation(FVector(900.f, 0.f, 0.f));
}
```

```text output
LogTemp: Вошёл Character_0
LogTemp: Вышел Character_0
```

- **`UBoxComponent`** это невидимая коробка. `SetBoxExtent` задаёт **половину** размера: здесь коробка 2 на 2 метра.
- **`AddDynamic`** говорит: «когда коснутся, позови эту функцию».
- У такой функции обязан быть **`UFUNCTION()`** и ровно эти параметры.

```quiz ue-q-111
Функция `OnEnter` написана, привязана, но без `UFUNCTION()`. Что будет?
- [ ] Сработает как обычно
- [x] Движок не найдёт её по имени и сразу об этом скажет
- [ ] Сработает один раз
> `AddDynamic` ищет функцию по имени, а имена движок знает только у помеченных.
```

## Кто с кем

У каждого компонента есть **тип** (мир, персонаж, снаряд) и **ответ** на каждый тип: Ignore, Overlap или Block. Если ответы двоих разные, побеждает более мягкий.

```pairs ue-q-112
Что выйдет из двух ответов
Block и Block = упрутся друг в друга
Block и Overlap = пройдут насквозь, но заметят
Overlap и Overlap = пройдут насквозь и заметят
Ignore и что угодно = не заметят совсем
> Готовые наборы ответов называются **профилями**: `BlockAll`, `OverlapAllDynamic`, `NoCollision`. В проектах обычно хватает их и пары своих.
```

```cpp run
// Wall.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Components/BoxComponent.h"
#include "Wall.generated.h"

UCLASS()
class AWall : public AActor {
    GENERATED_BODY()

public:
    AWall() {
        Box = CreateDefaultSubobject<UBoxComponent>(TEXT("Box"));
        Box->SetBoxExtent(FVector(10.f, 200.f, 200.f));
        Box->SetCollisionProfileName(TEXT("BlockAll"));
        RootComponent = Box;
    }

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UBoxComponent> Box;
};

// Level.cpp
#include "Wall.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<AWall>(FVector(300.f, 0.f, 0.f));
    AWall* Crate = World->SpawnActor<AWall>();
    Play(World, 0.1f);

    FHitResult Hit;
    Crate->SetActorLocation(FVector(600.f, 0.f, 0.f), true, &Hit);
    UE_LOG(LogTemp, Log, TEXT("Упёрся: %d, в %s, стоит на X=%.0f"), Hit.bBlockingHit, *Hit.GetActor()->GetName(), Crate->GetActorLocation().X);

    Crate->SetActorLocation(FVector(600.f, 0.f, 0.f));
    UE_LOG(LogTemp, Log, TEXT("Без проверки X=%.0f"), Crate->GetActorLocation().X);
}
```

```text output
LogTemp: Упёрся: 1, в Wall_0, стоит на X=280
LogTemp: Без проверки X=600
```

Второй параметр **`bSweep`** просит проверить дорогу. Без него актёр телепортируется, и стена ему не помеха.

## Только игрок

В зону заходят все: враги, снаряды, тележки. Поэтому первая строка обработчика почти всегда проверка.

```fill ue-q-113
Реагируем только на персонажа
---
if (ACharacter* Hero = [[Cast<ACharacter>(Other)|Other]]) OpenDoor();
> `Other` это любой актёр. `Cast` пропустит только персонажа.
```

```compare unreal
Box->OnComponentBeginOverlap.AddDynamic(this, &AZone::OnEnter);
=== unity
void OnTriggerEnter(Collider other) {
    if (other.CompareTag("Player")) OpenDoor();
}
> У коллайдера ставят галочку Is Trigger. Функцию движок находит по имени.
=== godot
func _on_body_entered(body):
    if body is Player: open_door()
> Узел `Area3D` и его сигнал `body_entered`.
=== roblox
zone.Touched:Connect(function(part)
    if part.Parent:FindFirstChild("Humanoid") then openDoor() end
end)
> Касается каждая часть тела отдельно.
```

```work
Не сработало? Проверь пять вещей
У обоих включено **Generate Overlap Events**. Столкновения включены. Ответы подходят. Хотя бы один из двоих двигается. На функции есть `UFUNCTION()`. В редакторе команда `show Collision` рисует все коробки, и половина загадок пропадает сразу.
```

## Что запомнить

- Block останавливает, Overlap замечает.
- Обработчику нужен `UFUNCTION()` и точные параметры.
- Сначала проверь, кто вошёл.
