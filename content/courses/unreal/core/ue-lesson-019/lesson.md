# C++ и Blueprint вместе

Программист пишет на C++ то, что должно быть быстрым и надёжным. Дизайнер в Blueprint добавляет звук, цвет и случайности. Нужен мост: какие функции ему **видны** и что он может **заменить**.

## Архив Горизонта

Кай дал Даше дверь с одной ручкой: «Открыть». Даша добавила песню, искры и аплодисменты. Дверь открывалась четыре минуты. Гости не жаловались, они хлопали.

## Три моста

```cpp run
// Door.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Door.generated.h"

UCLASS(Blueprintable)
class ADoor : public AActor {
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, Category = "Дверь")
    void Open() {
        if (!CanOpen()) return;
        UE_LOG(LogTemp, Log, TEXT("C++: дверь открыта"));
        OnOpened();
    }

    UFUNCTION(BlueprintNativeEvent, Category = "Дверь")
    bool CanOpen();

    UFUNCTION(BlueprintImplementableEvent, Category = "Дверь")
    void OnOpened();
};

// Door.cpp
#include "Door.h"

bool ADoor::CanOpen_Implementation() { return true; }

// Level.cpp
#include "Door.h"

void PlayLevel(UWorld* World) {
    ADoor* Door = World->SpawnActor<ADoor>();
    Door->Open();

    InBlueprint<ADoor>(TEXT("OnOpened"), [](ADoor* Self) { UE_LOG(LogTemp, Log, TEXT("Blueprint: искры и песня")); });
    Door->Open();
}
```

```text output
LogTemp: C++: дверь открыта
LogTemp: C++: дверь открыта
LogTemp: Blueprint: искры и песня
```

`InBlueprint` в уроке играет роль дизайнера, который собрал событие из блоков.

```pairs ue-q-191
Какую пометку поставить
дизайнер вызывает мою функцию = BlueprintCallable
дизайнер спрашивает и ничего не меняет = BlueprintPure
я объявляю, дизайнер пишет целиком = BlueprintImplementableEvent
моё поведение по умолчанию, но его можно заменить = BlueprintNativeEvent
> У `ImplementableEvent` тела в C++ нет вообще. У `NativeEvent` оно есть и называется `…_Implementation`.
```

```bug ue-q-192
Проект не собирается. Какая строка лишняя?
---
UFUNCTION(BlueprintImplementableEvent)
void OnOpened();
// Door.cpp
void ADoor::OnOpened() { PlaySong(); } <-
> Тело такому событию даёт Blueprint. Хочешь своё по умолчанию, возьми `BlueprintNativeEvent` и напиши `OnOpened_Implementation`.
```

## Поля для дизайнера

```cpp run
// Chest.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Chest.generated.h"

UCLASS(Blueprintable)
class AChest : public AActor {
    GENERATED_BODY()

public:
    UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Сундук")
    int32 Coins = 10;

    UFUNCTION(BlueprintPure, Category = "Сундук")
    bool IsRich() const { return Coins >= 100; }
};

// Level.cpp
#include "Chest.h"

void PlayLevel(UWorld* World) {
    SetInDetails(AChest::StaticClass(), TEXT("Coins"), TEXT("250"));
    const AChest* Chest = World->SpawnActor<AChest>();
    UE_LOG(LogTemp, Log, TEXT("%d монет, богатый: %d"), Chest->Coins, Chest->IsRich());
}
```

```text output
LogTemp: 250 монет, богатый: 1
```

В проекте дизайнер создаёт наследника: правой кнопкой по классу, **Create Blueprint class based on Chest**. Получится `BP_Chest` со своей моделью, звуком и числом монет. На уровень ставят его, а не C++ класс.

```quiz ue-q-193
Модель и звук сундука в C++ прописали путём к файлу. Чем это плохо?
- [ ] Так не соберётся
- [x] Файл переместят, и путь сломается, а дизайнер не сможет выбрать другую модель
- [ ] C++ не умеет открывать модели
> Код объявляет поле, а файл выбирают в `BP_Chest`. Так C++ не знает ни одного имени картинки.
```

```compare unreal
UFUNCTION(BlueprintImplementableEvent)
void OnOpened();
=== unity
[SerializeField] UnityEvent onOpened;
onOpened.Invoke();
> Дизайнер подключает реакцию в инспекторе. Блоки есть в Visual Scripting.
=== godot
signal opened
opened.emit()
> Сигнал соединяют в редакторе. Своих блоков в Godot нет.
=== roblox
opened:Fire()
> `BindableEvent` слушает любой другой скрипт.
```

```work
Где провести границу
Хорошее правило: **правила в C++, впечатления в Blueprint**. Сколько стоит удар, решает C++, как трясётся камера, решает дизайнер. Blueprint в `Tick` с большим циклом заметно медленнее, и такие места переносят в C++. Остальное переносить незачем.
```

## Что запомнить

- `BlueprintCallable` зовут, `ImplementableEvent` пишут, `NativeEvent` заменяют.
- На уровень ставят `BP_`-наследника.
- Пути к файлам в C++ не пишут.
