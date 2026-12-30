# Кадр за кадром

Игра это много картинок в секунду. Перед каждой движок спрашивает актёров: «Что нового?» Ответ пишут в функции **`Tick`**.

## Архив Горизонта

Кай сделал чайник, который греется на градус за кадр. На мощном компьютере чайник закипел мгновенно и улетел в окно. На старом ноутбуке не закипел до пенсии. Гости пили воду разной степени неудачи.

## Tick

```cpp run
// Kettle.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Kettle.generated.h"

UCLASS()
class AKettle : public AActor {
    GENERATED_BODY()

public:
    AKettle() { PrimaryActorTick.bCanEverTick = true; }

    virtual void Tick(float DeltaTime) override {
        Super::Tick(DeltaTime);
        Heat += 20.f * DeltaTime;
        UE_LOG(LogTemp, Log, TEXT("%.1f градусов"), Heat);
    }

    float Heat = 0.f;
};

// Level.cpp
#include "Kettle.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<AKettle>();
    Play(World, 1.f, 4);
}
```

```text output
LogTemp: 5.0 градусов
LogTemp: 10.0 градусов
LogTemp: 15.0 градусов
LogTemp: 20.0 градусов
```

- **Конструктор** `AKettle()` готовит актёра. Здесь он включает `Tick`: по умолчанию он выключен.
- **`DeltaTime`** это сколько секунд прошло с прошлого кадра.
- `Play(World, 1.f, 4)` играет секунду по четыре кадра. Поменяй 4 на 10: строк станет больше, а в конце будет тот же жар.

Тело функции здесь прямо в заголовке, так пример короче. В проекте длинные функции кладут в `.cpp`.

## Градус за кадр

```predict ue-q-021
Чайник греется на `1` за кадр, без `DeltaTime`. Что выведет программа?
---
// Kettle.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Kettle.generated.h"

UCLASS()
class AKettle : public AActor {
    GENERATED_BODY()

public:
    AKettle() { PrimaryActorTick.bCanEverTick = true; }
    virtual void Tick(float DeltaTime) override { Heat += 1.f; }
    float Heat = 0.f;
};

// Level.cpp
#include "Kettle.h"

void PlayLevel(UWorld* World) {
    AKettle* Kettle = World->SpawnActor<AKettle>();
    Play(World, 1.f, 30);
    UE_LOG(LogTemp, Log, TEXT("%.0f"), Kettle->Heat);
    Play(World, 1.f, 120);
    UE_LOG(LogTemp, Log, TEXT("%.0f"), Kettle->Heat);
}
= LogTemp: 30
= LogTemp: 150
> За первую секунду 30 градусов, за вторую ещё 120. Чем быстрее компьютер, тем горячее чай. Всё, что идёт со временем, умножают на `DeltaTime`.
```

```quiz ue-q-022
Дверь должна открываться со скоростью 90 градусов в секунду. Что писать в `Tick`?
- [ ] `Angle += 90;`
- [x] `Angle += 90 * DeltaTime;`
- [ ] `Angle = 90 / DeltaTime;`
> Скорость в секунду умножить на долю секунды. За шестьдесят кадров набежит ровно девяносто.
```

## Tick забыли включить

```bug ue-q-023
Актёр собрался, но `Tick` молчит. Какой строки не хватает рядом с отмеченной?
---
ALift::ALift() {
    Speed = 200.f; <-
}
void ALift::Tick(float DeltaTime) {
    Super::Tick(DeltaTime);
    Height += Speed * DeltaTime;
}
> В конструкторе нет `PrimaryActorTick.bCanEverTick = true;`. Ошибки не будет, просто тишина. Это первое, что проверяют.
```

## Не спрашивай каждый кадр

```cpp run
// Guard.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Guard.generated.h"

UCLASS()
class AGuard : public AActor {
    GENERATED_BODY()

public:
    AGuard() {
        PrimaryActorTick.bCanEverTick = true;
        PrimaryActorTick.TickInterval = 0.5f;
    }
    virtual void Tick(float DeltaTime) override {
        UE_LOG(LogTemp, Log, TEXT("Обход. Прошло %.1f с"), DeltaTime);
    }
};

// Level.cpp
#include "Guard.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<AGuard>();
    Play(World, 2.f, 10);
}
```

```text output
LogTemp: Обход. Прошло 0.5 с
LogTemp: Обход. Прошло 0.5 с
LogTemp: Обход. Прошло 0.5 с
LogTemp: Обход. Прошло 0.5 с
```

Сторож смотрит дважды в секунду, а не шестьдесят раз. **`TickInterval`** задаёт перерыв, и `DeltaTime` тогда равен ему.

```compare unreal
virtual void Tick(float DeltaTime) override {
    Heat += 20.f * DeltaTime;
}
=== unity
void Update() {
    heat += 20f * Time.deltaTime;
}
> Включать не надо: раз `Update` написан, он работает.
=== godot
func _process(delta):
    heat += 20.0 * delta
> `delta` тоже приходит параметром.
=== roblox
RunService.Heartbeat:Connect(function(delta)
    heat += 20 * delta
end)
> На кадры подписываются как на событие.
```

```work
Tick это не бесплатно
Тысяча актёров с пустым `Tick` уже заметна в профилировщике. Поэтому в движке он выключен. Дверь, которая ждёт игрока, в `Tick` не нужна: ей хватит события или таймера. Они будут через несколько уроков.
```

## Что запомнить

- `Tick` включают в конструкторе.
- Скорость всегда умножают на `DeltaTime`.
- Если можно без `Tick`, лучше без него.
