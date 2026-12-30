# TArray и TMap

`TArray` это `std::vector`, который знаком с движком: его видно в редакторе, его умеют сохранить и передать по сети. `TMap` так же заменяет `std::map`.

## Архив Горизонта

Тимур носил список посылок в голове. Голова у него хорошая, но круглая. Имена по краям скатывались. Теперь список лежит в `TArray`, а голова отдыхает и ест пирожок.

## Список

```cpp run
#include "CoreMinimal.h"

void PlayLevel(UWorld* World) {
    TArray<FString> Bag{TEXT("лампа"), TEXT("чай")};
    Bag.Add(TEXT("ключ"));
    Bag.AddUnique(TEXT("чай"));
    UE_LOG(LogTemp, Log, TEXT("Вещей: %d, последняя %s"), Bag.Num(), *Bag.Last());

    Bag.Remove(TEXT("чай"));
    Bag.Sort();
    for (const FString& Item : Bag) UE_LOG(LogTemp, Log, TEXT("- %s"), *Item);

    UE_LOG(LogTemp, Log, TEXT("%d %d"), Bag.Find(TEXT("лампа")), Bag.Find(TEXT("слон")));
}
```

```text output
LogTemp: Вещей: 3, последняя ключ
LogTemp: - ключ
LogTemp: - лампа
LogTemp: 1 -1
```

- Размер это **`Num()`**, а не `size()`.
- **`Remove`** убирает все такие элементы, `RemoveAt(2)` один по номеру.
- Не нашлось: `Find` вернёт `-1`. У этого числа есть имя, **`INDEX_NONE`**.

```cpp run crash
#include "CoreMinimal.h"

void PlayLevel(UWorld* World) {
    TArray<int32> Scores{10, 20, 30};
    UE_LOG(LogTemp, Log, TEXT("%d"), Scores[Scores.Num()]);
}
```

Движок проверяет номер сам и останавливает игру с понятной причиной. Спросить заранее поможет `Scores.IsValidIndex(3)`.

## Поиск по условию

```cpp run
#include "CoreMinimal.h"

struct FEnemy {
    FString Name;
    int32 Health;
};

void PlayLevel(UWorld* World) {
    TArray<FEnemy> Enemies{{TEXT("Слизень"), 5}, {TEXT("Робот"), 80}, {TEXT("Голубь"), 30}};

    Enemies.Sort([](const FEnemy& A, const FEnemy& B) { return A.Health > B.Health; });
    UE_LOG(LogTemp, Log, TEXT("Самый крепкий: %s"), *Enemies[0].Name);

    if (const FEnemy* Weak = Enemies.FindByPredicate([](const FEnemy& Enemy) { return Enemy.Health < 10; })) {
        UE_LOG(LogTemp, Log, TEXT("Почти готов: %s"), *Weak->Name);
    }
    const int32 Gone = Enemies.RemoveAll([](const FEnemy& Enemy) { return Enemy.Health < 50; });
    UE_LOG(LogTemp, Log, TEXT("Ушло %d, осталось %d"), Gone, Enemies.Num());
}
```

```text output
LogTemp: Самый крепкий: Робот
LogTemp: Почти готов: Слизень
LogTemp: Ушло 2, осталось 1
```

**`FindByPredicate`** возвращает указатель на элемент или `nullptr`. Проверяй его сразу, в том же `if`.

```quiz ue-q-071
Что случится, если удалить элемент прямо внутри `for (auto& Enemy : Enemies)`?
- [ ] Цикл подстроится сам
- [x] Движок остановит игру: список изменился во время обхода
- [ ] Удалится соседний элемент
> Собери условие и позови `RemoveAll`. Или иди по номерам с конца: тогда удаление не сдвигает тех, кто впереди.
```

## Словарь

```cpp run
#include "CoreMinimal.h"

void PlayLevel(UWorld* World) {
    TMap<FName, int32> Prices;
    Prices.Add(TEXT("Tea"), 20);
    Prices.Add(TEXT("Cocoa"), 35);

    if (const int32* Price = Prices.Find(TEXT("Cocoa"))) UE_LOG(LogTemp, Log, TEXT("Какао: %d"), *Price);
    UE_LOG(LogTemp, Log, TEXT("Слон: %d"), Prices.FindRef(TEXT("Elephant")));

    Prices.FindOrAdd(TEXT("Tea")) += 5;
    for (const TPair<FName, int32>& Pair : Prices) {
        UE_LOG(LogTemp, Log, TEXT("%s = %d"), *Pair.Key.ToString(), Pair.Value);
    }
}
```

```text output
LogTemp: Какао: 35
LogTemp: Слон: 0
LogTemp: Tea = 25
LogTemp: Cocoa = 35
```

```pairs ue-q-072
Как спросить словарь
Find(Key) = указатель или nullptr
FindRef(Key) = значение или ноль, без ошибки
FindOrAdd(Key) = создать, если нет, и вернуть
Prices[Key] = нет ключа, и игра останавливается
> Порядок в `TMap` не обещан. Нужен порядок, вызови `KeySort` или `ValueSort` перед обходом.
```

```fill ue-q-073
Число предметов в списке
---
const int32 Count = Items.[[Num()|size()]];
> Имена у контейнеров движка свои. `size()` из привычки пишут все, и компилятор всех поправляет.
```

```compare unreal
TArray<FString> Bag;
Bag.Add(TEXT("чай"));
TMap<FName, int32> Prices;
=== unity
var bag = new List<string>();
bag.Add("чай");
var prices = new Dictionary<string, int>();
> Словарь в инспекторе Unity из коробки не показывает.
=== godot
var bag: Array[String] = []
bag.append("чай")
var prices := {}
> Оба типа видны в инспекторе.
=== roblox
local bag = {}
table.insert(bag, "чай")
local prices = {Tea = 20}
> Список и словарь это одна таблица.
```

```work
Память под список
`TArray` растёт рывками: кончилось место, и он переезжает в кусок побольше. Если знаешь, что будет сто врагов, скажи заранее: `Enemies.Reserve(100)`. А чтобы не выделять память каждый кадр, список держат полем и очищают через `Reset()`: место остаётся за ним.
```

## Что запомнить

- `Num`, `Add`, `Remove`, `Find`, `IsValidIndex`.
- `Find` у словаря даёт указатель, проверь его.
- Во время обхода список не меняют.
