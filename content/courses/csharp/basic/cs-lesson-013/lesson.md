# Словарь Dictionary

Подпиши каждую деталь на складе, чтобы находить её количество по названию, а не перебирать ящики по порядку.

Словарь быстро находит значение по ключу, например цену товара по его коду.

## Архив Горизонта

Для Дельты нужны запасные части, а на складе сорок ящиков без подписей. Чтобы найти шестерёнки, Рен открывает все подряд. Иона предлагает подписать каждый.

## Поиск по двум массивам

Сначала посмотрим, как легко запутать детали и их количества, если хранить их отдельно:

```csharp run
string[] names = { "bolt", "gear", "wire" };
int[] counts = { 40, 12, 7 };

for (int i = 0; i < names.Length; i++)
{
    if (names[i] == "gear")
    {
        Console.WriteLine(counts[i]);
    }
}
```

```text output
12
```

Чтобы найти `gear`, приходится искать его позицию в одном массиве, а затем брать значение на той же позиции в другом.

## Соедини название с количеством

Словарь хранит пары «ключ–значение». Здесь ключ — название детали, а значение — её количество:

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int>
{
    ["bolt"] = 40,
    ["gear"] = 12
};

stock["gear"] -= 2;
stock["wire"] = 7;

Console.WriteLine(stock["gear"]);
Console.WriteLine(stock.Count);
```

```text output
10
3
```

Ключи уникальны: запись по новому ключу добавляет пару, а запись по уже известному заменяет значение.

```quiz cs-q-113
В словаре есть одна пара: `"bolt"` → 40. Что останется после `stock["bolt"] = 5;`?
- [ ] Две пары с ключом `bolt`
- [x] Одна пара со значением 5
- [ ] Одна пара со значением 45
> У ключа может быть только одно текущее значение.
```

Если читать отсутствующий ключ напрямую, программа упадёт. Сначала спроси словарь методом `ContainsKey`:

```csharp run crash
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int> { ["bolt"] = 40 };

Console.WriteLine(stock["nut"]);
```

Чтобы перебрать все найденные сигналы, используй `counts.Keys`:

```csharp run
using System.Collections.Generic;

Dictionary<string, int> counts = new Dictionary<string, int>
{
    ["PING"] = 2,
    ["SOS"] = 3
};

foreach (string signal in counts.Keys)
{
    Console.WriteLine($"{signal}: {counts[signal]}");
}
```

```text output
PING: 2
SOS: 3
```

Цикл получает каждый ключ, а по нему программа читает и печатает число повторений.

## Что запомнить

- `Dictionary<string, int>` связывает название с числом.
- По ключу можно прочитать или заменить значение; новый ключ добавляет пару.
- `ContainsKey` проверяет наличие ключа, а `Keys` даёт список ключей для обхода.
