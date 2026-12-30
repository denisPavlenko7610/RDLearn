# FString, FName и FText

В обычном C++ строка одна. В Unreal их три, и новичков это злит. А дело простое: одну строку **меняют**, вторую **сравнивают**, третью **читает игрок**.

## Архив Горизонта

Зоя перевела игру на десять языков. Вместе с ней перевелось имя двери. По-французски дверь перестала открываться: код искал «Door», а нашёл «Porte». Дверь обиделась и учит испанский.

## Три типа

```cpp run
#include "CoreMinimal.h"

void PlayLevel(UWorld* World) {
    FString Note = TEXT("чай");
    Note += TEXT(" с мёдом");
    UE_LOG(LogTemp, Log, TEXT("%s, букв: %d"), *Note, Note.Len());

    FName Key = TEXT("Door_Main");
    UE_LOG(LogTemp, Log, TEXT("%d"), Key == TEXT("door_main"));

    FText Hello = FText::Format(LOCTEXT("Hello", "Привет, {0}! Монет: {1}"), FText::FromString(TEXT("Кай")), 12500);
    UE_LOG(LogTemp, Log, TEXT("%s"), *Hello.ToString());
}
```

```text output
LogTemp: чай с мёдом, букв: 11
LogTemp: 1
LogTemp: Привет, Кай! Монет: 12 500
```

```pairs ue-q-061
Какую строку взять
собрать путь к файлу из кусочков = FString
ключ предмета в таблице = FName
надпись на кнопке = FText
> `FName` лежит в общей таблице один раз, и сравнивают номера, а не буквы. Поэтому он быстрый, но менять его нельзя.
```

- **`TEXT("…")`** нужен вокруг каждой строки для движка: внутри у него свои широкие буквы.
- **`*Note`** в `UE_LOG` отдаёт буквы наружу. У `FName` и `FText` сначала `ToString()`.
- `FName` не видит разницы между большими и маленькими буквами.

## Звёздочку забыли

```cpp run broken
#include "CoreMinimal.h"

void PlayLevel(UWorld* World) {
    FString Name = TEXT("Кай");
    UE_LOG(LogTemp, Log, TEXT("Привет, %s"), Name);
}
```

Эту ошибку видели все, кто писал на Unreal. Теперь и ты.

## Что умеет FString

```cpp run
#include "CoreMinimal.h"

void PlayLevel(UWorld* World) {
    const FString Line = TEXT("  кухня;чай;3  ");
    TArray<FString> Parts;
    Line.TrimStartAndEnd().ParseIntoArray(Parts, TEXT(";"));
    for (const FString& Part : Parts) UE_LOG(LogTemp, Log, TEXT("[%s]"), *Part);

    const int32 Cups = FCString::Atoi(*Parts[2]);
    const FString Order = FString::Printf(TEXT("%s: %s x%d"), *Parts[0], *Parts[1], Cups + 1);
    UE_LOG(LogTemp, Log, TEXT("%s"), *Order);
    UE_LOG(LogTemp, Log, TEXT("%d"), Order.Contains(TEXT("чай")));
}
```

```text output
LogTemp: [кухня]
LogTemp: [чай]
LogTemp: [3]
LogTemp: кухня: чай x4
LogTemp: 1
```

**`FString::Printf`** собирает строку по образцу, а не печатает. Знаки те же: `%s` строка, `%d` целое, `%.1f` дробь с одним знаком.

```quiz ue-q-062
Проверяем, есть ли у игрока ключ `Key_Attic`, сто раз за кадр. Какой тип у имени ключа?
- [ ] `FString`, он умеет больше
- [x] `FName`, сравнение это сравнение двух чисел
- [ ] `FText`, вдруг ключ переведут
> А если ключ покажут игроку, надпись «Ключ от чердака» будет отдельным `FText`.
```

```bug ue-q-063
Какую строку нельзя показывать игроку в игре на трёх языках?
---
Title = LOCTEXT("Title", "Мастерская");
Price = FText::AsNumber(12500);
Hint = FText::FromString(TEXT("Нажми E")); <-
Button = LOCTEXT("Buy", "Купить");
> `FText::FromString` оборачивает готовый текст, и переводчик его не увидит. Надписи пишут через `LOCTEXT` или `NSLOCTEXT`: их движок собирает в файл для перевода.
```

```compare unreal
FString Order = FString::Printf(TEXT("%s x%d"), *Name, Count);
FName Key = TEXT("Attic");
=== unity
var order = $"{name} x{count}";
> Строка одна. Ключи сравнивают как строки или заводят `enum`.
=== godot
var order = "%s x%d" % [name, count]
var key = &"Attic"
> `&"…"` это `StringName`, родственник `FName`.
=== roblox
local order = `{name} x{count}`
> Строка одна, вставки в обратных кавычках.
```

```work
Надписи живут в таблице
В больших играх тексты не пишут в коде даже через `LOCTEXT`. Их держат в **String Table**: ключ и текст. Сценарист правит файл сам, программист не нужен, а переводчики получают всё одним списком.
```

## Что запомнить

- `FString` меняют, `FName` сравнивают, `FText` читает игрок.
- Каждая строка в `TEXT("…")`.
- В `UE_LOG` строку передают со звёздочкой.
