# Iterator

Ты научишься обходить коллекцию, не раскрывая, как она устроена.

## Архив Горизонта

Журнал переписали со списка на кольцевой буфер, и сломались все циклы, читавшие индексы.

## Доступ к внутренностям

```csharp
for (int i = 0; i < log.Items.Count; i++) { /* знает, что это список */ }
```

## Свой порядок обхода

`yield return` превращает метод в итератор.

```csharp run
using System.Collections.Generic;

var shelf = new Shelf();
foreach (var item in shelf.InReverse())
    Console.WriteLine(item);

class Shelf
{
    private readonly string[] items = { "воздух", "вода", "топливо" };

    public IEnumerable<string> InReverse()
    {
        for (int i = items.Length - 1; i >= 0; i--)
            yield return items[i];
    }
}
```

```text output
топливо
вода
воздух
```

Вызывающий видит последовательность, а массив остаётся внутри.

```csharp run
using System.Collections.Generic;

foreach (var value in Numbers())
{
    Console.WriteLine($"получили {value}");
    if (value == 2)
        break;
}

static IEnumerable<int> Numbers()
{
    for (int i = 1; i <= 1000; i++)
    {
        Console.WriteLine($"создаём {i}");
        yield return i;
    }
}
```

```text output
создаём 1
получили 1
создаём 2
получили 2
```

Элементы появляются по требованию: до третьего дело не дошло.

```quiz dp-q-241
Когда выполняется тело метода с yield?
- [x] По мере обхода
- [ ] Сразу при вызове
- [ ] После программы
> Это отложенное выполнение.
```

```text
foreach → MoveNext → до следующего yield return
```

## Компромисс

Отложенный обход удивляет, когда источник изменили между созданием и чтением. Если нужен снимок, сделай `ToArray`.

```quiz dp-q-242
Что даёт итератор вместо открытого списка?
- [x] Скрытое внутреннее устройство
- [ ] Сортировку бесплатно
- [ ] Потокобезопасность
> Структуру можно поменять, не ломая вызывающих.
```

## Что запомнить

- `yield return` строит итератор.
- Обход ленивый.
- Снимок делают явно.
