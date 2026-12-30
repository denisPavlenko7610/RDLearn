# Место и движение

У каждого актёра есть место, поворот и размер. Место это **`FVector`**, поворот **`FRotator`**. Меняешь их каждый кадр, и актёр едет.

## Архив Горизонта

Сэм велел тележке ехать «сто вперёд». Тележка проехала метр и гордо встала. Сэм велел «десять тысяч». Тележку нашли в соседнем городе. Она там уже работает и не хочет обратно.

## Сантиметры и оси

```cpp run
// Cart.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Cart.generated.h"

UCLASS()
class ACart : public AActor {
    GENERATED_BODY()

public:
    ACart() {
        PrimaryActorTick.bCanEverTick = true;
        RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    }
    virtual void Tick(float DeltaTime) override {
        Super::Tick(DeltaTime);
        AddActorWorldOffset(FVector(Speed, 0.f, 0.f) * DeltaTime);
    }
    float Speed = 100.f;
};

// Level.cpp
#include "Cart.h"

void PlayLevel(UWorld* World) {
    ACart* Cart = World->SpawnActor<ACart>(FVector(0.f, 200.f, 50.f));
    UE_LOG(LogTemp, Log, TEXT("%s"), *Cart->GetActorLocation().ToString());
    Play(World, 3.f);
    UE_LOG(LogTemp, Log, TEXT("%s"), *Cart->GetActorLocation().ToString());
}
```

```text output
LogTemp: X=0.000 Y=200.000 Z=50.000
LogTemp: X=300.000 Y=200.000 Z=50.000
```

- Единица длины это **сантиметр**: `100` значит метр.
- **X** вперёд, **Y** вправо, **Z** вверх.
- У актёра без **`RootComponent`** места нет вообще: он всегда в нуле. Про компоненты будет отдельный урок.

```pairs ue-q-041
Куда ведёт
FVector(100, 0, 0) = метр вперёд
FVector(0, 100, 0) = метр вправо
FVector(0, 0, 100) = метр вверх
FRotator(0, 90, 0) = повернуться направо
> В `FRotator` три угла: Pitch кивает, Yaw крутит, Roll кладёт набок. Порядок именно такой.
```

## Вперёд относительно себя

```cpp run
// Cart.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Cart.generated.h"

UCLASS()
class ACart : public AActor {
    GENERATED_BODY()

public:
    ACart() { RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root")); }

    void Drive(float Distance) { AddActorWorldOffset(GetActorForwardVector() * Distance); }
};

// Level.cpp
#include "Cart.h"

void PlayLevel(UWorld* World) {
    ACart* Cart = World->SpawnActor<ACart>();
    Cart->Drive(300.f);
    Cart->AddActorWorldRotation(FRotator(0.f, 90.f, 0.f));
    Cart->Drive(100.f);
    UE_LOG(LogTemp, Log, TEXT("%s"), *Cart->GetActorLocation().ToString());
}
```

```text output
LogTemp: X=300.000 Y=100.000 Z=0.000
```

**`GetActorForwardVector()`** это направление взгляда, стрелка длиной 1. Умножь на расстояние и получишь шаг.

## К цели

Направление к цели это «куда минус откуда». Длину берут отдельно.

```cpp run
// Cart.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Cart.generated.h"

UCLASS()
class ACart : public AActor {
    GENERATED_BODY()

public:
    ACart() {
        PrimaryActorTick.bCanEverTick = true;
        RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    }
    virtual void Tick(float DeltaTime) override {
        Super::Tick(DeltaTime);
        const FVector Way = Target - GetActorLocation();
        const float Step = Speed * DeltaTime;
        if (Way.Size() <= Step) {
            SetActorLocation(Target);
            UE_LOG(LogTemp, Log, TEXT("На месте"));
            SetActorTickEnabled(false);
        } else {
            AddActorWorldOffset(Way.GetSafeNormal() * Step);
        }
    }
    FVector Target = FVector::ZeroVector;
    float Speed = 250.f;
};

// Level.cpp
#include "Cart.h"

void PlayLevel(UWorld* World) {
    ACart* Cart = World->SpawnActor<ACart>();
    Cart->Target = FVector(300.f, 400.f, 0.f);
    Play(World, 1.f);
    UE_LOG(LogTemp, Log, TEXT("%s"), *Cart->GetActorLocation().ToString());
    Play(World, 2.f);
    UE_LOG(LogTemp, Log, TEXT("%s"), *Cart->GetActorLocation().ToString());
}
```

```text output
LogTemp: X=150.000 Y=200.000 Z=0.000
LogTemp: На месте
LogTemp: X=300.000 Y=400.000 Z=0.000
```

**`GetSafeNormal()`** оставляет направление и делает длину равной 1. Слово Safe не зря: у нулевого вектора направления нет, и функция спокойно вернёт ноль.

```quiz ue-q-042
Зачем проверка `Way.Size() <= Step`?
- [ ] Чтобы ехать быстрее
- [x] Иначе тележка перескочит цель и будет дёргаться туда и обратно
- [ ] Без неё `Tick` не выключится
> Последний шаг почти никогда не равен остатку пути. Поэтому на нём ставят точно в цель.
```

```fill ue-q-043
Направление от врага к игроку, длиной 1
---
FVector Direction = ([[PlayerLocation - EnemyLocation|EnemyLocation - PlayerLocation]]).GetSafeNormal();
> Куда минус откуда. Перепутаешь, и враг побежит прочь. Иногда так и задумано.
```

```compare unreal
AddActorWorldOffset(GetActorForwardVector() * 100.f * DeltaTime);
=== unity
transform.position += transform.forward * 1f * Time.deltaTime;
> Метры, а не сантиметры. Вперёд смотрит ось Z, вверх Y.
=== godot
position += -transform.basis.z * 1.0 * delta
> Метры. Вперёд это минус Z.
=== roblox
part.CFrame += part.CFrame.LookVector * 4 * delta
> Длину меряют в «студах», вверх смотрит Y.
```

```work
Не таскай актёра руками без нужды
`SetActorLocation` телепортирует: сквозь стену пройдёт и не заметит. Второй параметр `bSweep = true` просит проверить дорогу и остановиться у препятствия. А персонажей водит готовый `CharacterMovementComponent`: он знает про ступеньки, склоны и прыжки.
```

## Что запомнить

- 100 единиц это метр. X вперёд, Y вправо, Z вверх.
- Направление это «куда минус откуда» и `GetSafeNormal()`.
- На последнем шаге ставь точно в цель.
