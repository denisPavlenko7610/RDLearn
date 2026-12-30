# Ошибки, скорость и сборка

Работает в редакторе, а у друга вылетает. Работает быстро, а на уровне с сотней врагов тормозит. Последний урок о том, как ловить такое **до** друга.

## Архив Горизонта

Марк отдал игру Арсену со словами «всё проверил». Игра спросила у Арсена пароль от Маркова ноутбука и закрылась. Марк проверил ещё раз. На другом ноутбуке. Там игра спросила, где первый ноутбук.

## check и ensure

```cpp run crash
// Chest.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Chest.generated.h"

UCLASS()
class AChest : public AActor {
    GENERATED_BODY()

public:
    void Open(int32 Coins, AActor* Who) {
        if (!ensure(Coins >= 0)) Coins = 0;
        UE_LOG(LogTemp, Log, TEXT("Монет %d"), Coins);
        check(Who);
        UE_LOG(LogTemp, Log, TEXT("Берёт %s"), *Who->GetName());
    }
};

// Level.cpp
#include "Chest.h"

void PlayLevel(UWorld* World) {
    AChest* Chest = World->SpawnActor<AChest>();
    Chest->Open(-5, Chest);
    Chest->Open(10, nullptr);
}
```

- **`ensure`**: «странно, но живём дальше». Пишет отчёт один раз и возвращает результат проверки.
- **`check`**: «дальше нельзя». Останавливает игру и называет файл и строку. В готовой сборке его нет.

```pairs ue-q-221
Что поставить
игрок ввёл имя с пробелом = обычный if
настройку забыли заполнить, но есть запасная = ensure
без этого указателя функция бессмысленна = check
раз в кадр пишем в журнал только при беде = UE_CLOG
> Ошибки игрока ждём всегда и проверяем `if`. А `check` и `ensure` ловят наши собственные.
```

## Свой раздел журнала

```cpp run
// Kitchen.h
#pragma once
#include "CoreMinimal.h"

DECLARE_LOG_CATEGORY_EXTERN(LogKitchen, Log, All);

// Kitchen.cpp
#include "Kitchen.h"

DEFINE_LOG_CATEGORY(LogKitchen);

// Level.cpp
#include "Kitchen.h"

void PlayLevel(UWorld* World) {
    const int32 Heat = 95;
    UE_LOG(LogKitchen, Log, TEXT("Жар %d"), Heat);
    UE_CLOG(Heat > 90, LogKitchen, Warning, TEXT("Скоро убежит"));
}
```

```text output
LogKitchen: Жар 95
LogKitchen: Warning: Скоро убежит
```

`LogTemp` хорош на пять минут. Со своей категорией окно Output Log фильтруется одним щелчком, а лишнее выключают командой `Log LogKitchen Off`.

## Где тормозит

Не угадывай. В консоли игры, она открывается клавишей `~`:

- **`stat unit`** показывает, кто занят: Game (твой код), Draw (подготовка картинки) или GPU (видеокарта).
- **`stat game`** раскладывает Game: `Tick`, физика, анимация.
- **Unreal Insights** записывает всё подробно, по кадрам.

```quiz ue-q-222
`stat unit`: Frame 40 мс, Game 38 мс, Draw 6 мс, GPU 9 мс. Что делать?
- [ ] Уменьшить картинки
- [x] Искать тяжёлое в своём коде: тысячи `Tick`, поиск по всему уровню, большие циклы
- [ ] Убрать тени
> Самое медленное число и есть потолок. Видеокарта здесь отдыхает, тени её не ускорят.
```

```cpp run
// Crowd.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Crowd.generated.h"

UCLASS()
class ALookout : public AActor {
    GENERATED_BODY()

public:
    ALookout() {
        PrimaryActorTick.bCanEverTick = true;
        PrimaryActorTick.TickInterval = 0.25f;
    }
    virtual void Tick(float DeltaTime) override {
        Super::Tick(DeltaTime);
        ++Looks;
    }
    static inline int32 Looks = 0;
};

// Level.cpp
#include "Crowd.h"

void PlayLevel(UWorld* World) {
    for (int32 Index = 0; Index < 100; ++Index) World->SpawnActor<ALookout>();
    Play(World, 1.f, 60);
    UE_LOG(LogTemp, Log, TEXT("Взглядов за секунду: %d"), ALookout::Looks);
}
```

```text output
LogTemp: Взглядов за секунду: 400
```

Каждый кадр было бы шесть тысяч. Враг, который оглядывается четыре раза в секунду, глупее не выглядит.

## Собрать игру

```order ue-q-223
Отдать игру другу
1. Project Settings → Maps & Modes: выбрать стартовый уровень
2. Platforms → Windows → Binary Configuration: Shipping
3. Platforms → Windows → Package Project и выбрать папку
4. Запустить собранную игру самому, лучше на другом компьютере
5. Запаковать папку целиком и отправить
> В Shipping нет консоли, журнала и `check`. Поэтому перед ней собирают Development и играют в него.
```

```compare unreal
ensureMsgf(Coins >= 0, TEXT("Монет %d"), Coins);
=== unity
Debug.Assert(coins >= 0, "Монет " + coins);
> Скорость смотрят в окне Profiler, собирают через Build Profiles.
=== godot
assert(coins >= 0, "Монет %d" % coins)
> В готовой сборке `assert` пропадает. Собирают через Export.
=== roblox
assert(coins >= 0, "Монет мало")
> Собирать не надо: игру публикуют на сайт. Скорость в MicroProfiler.
```

```work
Сборка каждую ночь
«Собирается у меня» никого не радует. В командах сервер собирает игру каждую ночь и после каждой правки: ошибка видна утром, а не за день до выхода. Команда для этого уже есть, **RunUAT BuildCookRun**. А ошибки у игроков присылает **Crash Reporter**: файл, строка и что было до.
```

## Что запомнить

- `check` останавливает, `ensure` жалуется и живёт дальше.
- Сначала `stat unit`, потом правки.
- Собранную игру проверяют на чужом компьютере.
