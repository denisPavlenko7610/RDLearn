# Таймеры

«Закрой дверь через три секунды» и «стреляй дважды в секунду» это не работа для `Tick`. У мира есть **таймеры**: попросил и забыл, движок позовёт сам.

## Архив Горизонта

Аравинд каждую секунду смотрел, готов ли чай. За пять минут он посмотрел триста раз и ничего больше не сделал. Потом завёл таймер. Таймер зазвенел один раз. Освободилось двести девяносто девять взглядов.

## Позже и по кругу

```cpp run
// Kettle.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "TimerManager.h"
#include "Kettle.generated.h"

UCLASS()
class AKettle : public AActor {
    GENERATED_BODY()

protected:
    virtual void BeginPlay() override {
        Super::BeginPlay();
        GetWorldTimerManager().SetTimer(BubbleTimer, this, &AKettle::Bubble, 1.f, true);
        GetWorldTimerManager().SetTimer(ReadyTimer, this, &AKettle::Ready, 3.5f, false);
    }

    void Bubble() { UE_LOG(LogTemp, Log, TEXT("%.1f: бульк"), GetWorld()->GetTimeSeconds()); }

    void Ready() {
        UE_LOG(LogTemp, Log, TEXT("%.1f: готово"), GetWorld()->GetTimeSeconds());
        GetWorldTimerManager().ClearTimer(BubbleTimer);
    }

    FTimerHandle BubbleTimer;
    FTimerHandle ReadyTimer;
};

// Level.cpp
#include "Kettle.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<AKettle>();
    Play(World, 6.f);
}
```

```text output
LogTemp: 1.0: бульк
LogTemp: 2.0: бульк
LogTemp: 3.0: бульк
LogTemp: 3.5: готово
```

- Параметры по порядку: ручка, чей метод, какой, через сколько, повторять ли.
- **`FTimerHandle`** это ручка от таймера. За неё его останавливают.
- **`ClearTimer`** останавливает. Уже остановленный останавливать не страшно.

```order ue-q-121
Дверь закрывается сама
1. Игрок вошёл в зону, дверь открылась
2. SetTimer: позвать Close через 3 секунды
3. Игрок снова вошёл: SetTimer с той же ручкой заводит время заново
4. Прошло 3 секунды без гостей, движок зовёт Close
> Повторный `SetTimer` с той же ручкой заменяет старый таймер. Отдельно сбрасывать его не нужно.
```

## Сколько осталось

```cpp run
// Bomb.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "TimerManager.h"
#include "Bomb.generated.h"

UCLASS()
class ABomb : public AActor {
    GENERATED_BODY()

public:
    void Arm() {
        FTimerDelegate Action;
        Action.BindUObject(this, &ABomb::Pop, FString(TEXT("конфетти")));
        GetWorldTimerManager().SetTimer(Timer, Action, 5.f, false);
    }
    float Left() const { return GetWorldTimerManager().GetTimerRemaining(Timer); }

private:
    void Pop(FString What) { UE_LOG(LogTemp, Log, TEXT("Хлоп, %s"), *What); }

    FTimerHandle Timer;
};

// Level.cpp
#include "Bomb.h"

void PlayLevel(UWorld* World) {
    ABomb* Bomb = World->SpawnActor<ABomb>();
    Bomb->Arm();
    Play(World, 2.f);
    UE_LOG(LogTemp, Log, TEXT("Осталось %.1f"), Bomb->Left());
    Play(World, 4.f);
    UE_LOG(LogTemp, Log, TEXT("Осталось %.1f"), Bomb->Left());
}
```

```text output
LogTemp: Осталось 3.0
LogTemp: Хлоп, конфетти
LogTemp: Осталось -1.0
```

**`FTimerDelegate`** нужен, когда функции надо что-то передать. А `GetTimerRemaining` после срабатывания вернёт `-1`: таймера уже нет.

```quiz ue-q-122
Актёра уничтожили, а его таймер должен был сработать через секунду. Что случится?
- [x] Ничего: таймеры умирают вместе с хозяином
- [ ] Функция сработает на мёртвом актёре
- [ ] Игра упадёт
> Так работает `SetTimer` с методом актёра. А вот лямбда, которая запомнила `this`, ничего не проверит: для неё берут `CreateWeakLambda`.
```

```bug ue-q-123
Почему таймер никогда не срабатывает?
---
void AGun::Tick(float DeltaTime) {
    Super::Tick(DeltaTime);
    GetWorldTimerManager().SetTimer(Timer, this, &AGun::Shoot, 0.5f, false); <-
}
> Каждый кадр таймер заводят заново, и до полусекунды он не доживает. Заводят его один раз: в `BeginPlay` или по событию.
```

```compare unreal
GetWorldTimerManager().SetTimer(Timer, this, &AKettle::Bubble, 1.f, true);
=== unity
IEnumerator Bubble() {
    while (true) { yield return new WaitForSeconds(1f); Debug.Log("бульк"); }
}
> Повторы пишут корутиной или `async` с `Awaitable`.
=== godot
$Timer.start(1.0)
await get_tree().create_timer(3.5).timeout
> Узел `Timer` или разовый таймер через `await`.
=== roblox
task.delay(3.5, ready)
while task.wait(1) do print("бульк") end
> Паузы пишут прямо в коде: он выполняется отдельно.
```

```work
Таймер точнее, чем кажется
Таймер на 0,01 секунды при 30 кадрах в секунду сработает по три раза за кадр подряд, а не ровно. Для стрельбы пулемёта это важно: пули вылетят пачкой из одной точки. В таких местах считают время сами и раздвигают пули по пути.
```

## Что запомнить

- `SetTimer`: ручка, кто, что, через сколько, повторять ли.
- Та же ручка заводит таймер заново.
- Останавливает `ClearTimer`.
