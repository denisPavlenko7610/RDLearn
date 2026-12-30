# Мостик к Unreal

Unreal написан на C++, но говорит с акцентом: свои строки, свои списки, свой сборщик мусора. Почти каждой вещи из этого курса есть пара в движке. Осталось их познакомить.

## Архив Горизонта

Иона переехала в соседний город и месяц не могла купить хлеб. Там он называется «FBread». Хлеб тот же. Теперь дома она тоже просит FBread. Сэм делает вид, что понял.

## Словарь

```pairs ca-q-241
Соедини стандартное и движковое
`std::vector<int>` = `TArray<int32>`
`std::unordered_map` = `TMap`
`std::string` = `FString`
`std::unique_ptr` для своих данных = `TUniquePtr`
`assert` = `check`
> Свои контейнеры движок завёл раньше, чем стандартные стали быстрыми везде. Теперь на них держатся редактор, сохранения и сеть.
```

```cpp run
// Counter.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Counter.generated.h"

UCLASS()
class ACounter : public AActor {
    GENERATED_BODY()

protected:
    virtual void BeginPlay() override;

private:
    UPROPERTY(EditAnywhere)
    TArray<int32> Scores = {40, 90, 70};
};

// Counter.cpp
#include "Counter.h"

void ACounter::BeginPlay() {
    Super::BeginPlay();
    Scores.Sort([](int32 A, int32 B) { return A > B; });
    for (int32 Score : Scores) UE_LOG(LogTemp, Log, TEXT("%d"), Score);
}

// Level.cpp
#include "Counter.h"

void PlayLevel(UWorld* World) {
    World->SpawnActor<ACounter>();
    Play(World, 0.1f);
}
```

```text output
LogTemp: 90
LogTemp: 70
LogTemp: 40
```

Лямбда, цикл по списку, `override`, приватное поле: всё это ты знаешь. Нового здесь `UCLASS`, `UPROPERTY` и большие буквы.

## Кто хозяин памяти

В обычном C++ объектом владеет `unique_ptr`. В Unreal актёрами и `UObject` владеет **движок**: создаёт `SpawnActor` и `NewObject`, а убирает сборщик мусора.

```cpp run
// Crate.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Crate.generated.h"

UCLASS()
class ACrate : public AActor {
    GENERATED_BODY()
};

// Level.cpp
#include "Crate.h"

void PlayLevel(UWorld* World) {
    ACrate* Crate = World->SpawnActor<ACrate>();
    TWeakObjectPtr<ACrate> Memory = Crate;
    UE_LOG(LogTemp, Log, TEXT("есть: %d"), Memory.IsValid());
    Crate->Destroy();
    UE_LOG(LogTemp, Log, TEXT("есть: %d"), Memory.IsValid());
}
```

```text output
LogTemp: есть: 1
LogTemp: есть: 0
```

**`TWeakObjectPtr`** это номер и поколение из прошлого урока: сам узнаёт, что объекта больше нет.

```bug ca-q-242
Через минуту игры программа падает на `Weapon->Fire()`. Какая строка виновата?
---
UCLASS()
class AHero : public AActor {
    GENERATED_BODY()
    UWeapon* Weapon = nullptr; <-
};
> Нет `UPROPERTY()`: сборщик мусора не видит поле и считает оружие ничьим. Нужно `UPROPERTY() TObjectPtr<UWeapon> Weapon;`.
```

```quiz ca-q-243
Чем создать помощника, унаследованного от `UObject`?
- [ ] `new UHelper()`
- [ ] `std::make_unique<UHelper>()`
- [x] `NewObject<UHelper>(this)`
> Всё, что `UObject`, рождается через движок. Простые структуры `F…` создают как обычно.
```

## Правила дома

- Исключений нет. Ошибка это `ensure`, запись в журнал или `bool`.
- Имена с приставкой: `A` актёр, `U` объект, `F` структура, `E` перечисление, `T` шаблон, `b` у булевых.
- Из других потоков актёров не трогают. Считают в `Async` или `UE::Tasks`, а применяют в игровом потоке.
- Умные указатели стандартной библиотеки для `UObject` не годятся, для своих данных можно, но берут движковые.

```order ca-q-244
Долгий поиск пути, а игра не должна замереть
1. Скопировать нужные данные карты
2. Отдать задачу в другой поток
3. Посчитать путь, не трогая актёров
4. Вернуться в игровой поток и отдать путь роботу
> Те же правила, что и с `std::async`: общего как можно меньше, результат забирает один.
```

```compare cpp
TArray<int32> Scores = {40, 90, 70};
World->SpawnActor<ACrate>();
=== c
int scores[] = {40, 90, 70};
> У Raylib и SDL движок это набор функций.
=== csharp
List<int> scores = [40, 90, 70];
Instantiate(cratePrefab);
> Unity: вместо `UPROPERTY` пишут `[SerializeField]`.
=== python
scores = [40, 90, 70]
> Python в Unreal работает только в редакторе.
=== javascript typescript
scene.add(new Mesh(geometry, material));
> Three.js.
=== rust
commands.spawn((Crate, Transform::default()));
> Bevy.
=== swift
scene.addChild(crate)
> SpriteKit.
=== java kotlin
world.addEntity(crate)
> jMonkeyEngine и libGDX.
=== go
game.crates = append(game.crates, crate)
> Список держат сами.
=== php
$scores = [40, 90, 70];
> Игровых движков почти нет.
```

```work
Что спросят на собеседовании
Почему `UPROPERTY` обязателен, чем `TObjectPtr` отличается от `TWeakObjectPtr`, что делает Unreal Header Tool, где писать логику, в C++ или Blueprint. И чистый C++: виртуальный деструктор, перемещение, что внутри `vector`. Второе ты уже умеешь, первое ждёт в курсе по Unreal.
```

## Что запомнить

- Знания C++ переезжают, меняются имена.
- `UObject` принадлежит движку, поле помечает `UPROPERTY`.
- Актёров трогает только игровой поток.
