# FrozenDictionary: построить один раз

Справочник загружают один раз, а читают миллионы. Для такого случая есть словарь, который вложил все силы в чтение.

## Архив Горизонта

Коды приборов загружали при старте и читали миллионы раз, но кто-то дописал в справочник прямо из обработчика.

## Заморозить после построения

```csharp run
using System.Collections.Frozen;
using System.Collections.Generic;

var source = new Dictionary<string, int> { ["N-1"] = 10, ["N-2"] = 20 };
FrozenDictionary<string, int> codes = source.ToFrozenDictionary();
source["N-1"] = 99;
Console.WriteLine(codes["N-1"]);
Console.WriteLine(codes.ContainsKey("N-3"));
```

```text output
10
False
```

`ToFrozenDictionary` копирует данные и строит структуру, оптимизированную для чтения. Изменить её нельзя: у типа нет методов `Add` и `Remove`.

```quiz csa-q-161
Что увидит замороженный словарь после изменения источника?
- [x] Прежнее значение
- [ ] Новое значение
- [ ] Исключение
> Данные скопированы при построении.
```

## Сравнение ключей задают при построении

```csharp run
using System.Collections.Frozen;
using System.Collections.Generic;

var codes = new Dictionary<string, int> { ["pump"] = 1 }
    .ToFrozenDictionary(StringComparer.OrdinalIgnoreCase);
Console.WriteLine(codes.TryGetValue("PUMP", out int id) ? id : -1);
```

```text output
1
```

Для внешних ключей обычно берут `StringComparer.Ordinal` или `OrdinalIgnoreCase`: культура машины не должна менять результат.

```quiz csa-q-162
Когда FrozenDictionary оправдан?
- [x] Построен один раз и читается много раз
- [ ] Часто меняется
- [ ] Содержит один элемент и читается один раз
> Построение дороже обычного, чтение дешевле.
```

```pairs csa-q-163
Соедини словарь и случай, для которого он сделан.
Dictionary = обычная работа: добавляют, меняют, читают
ConcurrentDictionary = меняют сразу из нескольких потоков
ImmutableDictionary = нужны прежние версии
FrozenDictionary = построили при старте и только читают
> Все четыре отвечают на один вопрос «что лежит по ключу», но платят за разное.
```

## Ограничения

Построение замороженной коллекции заметно дороже, чем обычного словаря. Выигрыш в чтении зависит от типа ключей и размера, поэтому его проверяют измерением на своих данных.

## Что запомнить

- Замороженная коллекция не меняется.
- Сравнитель выбирают при построении.
- Отсутствие ключа проверяют `TryGetValue`.
