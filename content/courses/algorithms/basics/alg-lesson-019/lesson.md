# Равенство ключей

Словарь ищет корзину по хешу, а внутри корзины сравнивает ключи. Если эти две вещи не согласованы, положенное в словарь пропадает у всех на глазах.

## Архив Горизонта

Даша записала поломку для клетки (3, 5) большого экрана. Через минуту спросила про клетку (3, 5), и программа ответила: такой нет.

## Та же клетка, другой объект

```csharp run
using System.Collections.Generic;

var byClass = new Dictionary<CellClass, string>();
byClass[new CellClass(3, 5)] = "погасла";
Console.WriteLine(byClass.ContainsKey(new CellClass(3, 5)));

var byRecord = new Dictionary<Cell, string>();
byRecord[new Cell(3, 5)] = "погасла";
Console.WriteLine(byRecord.ContainsKey(new Cell(3, 5)));

class CellClass(int x, int y)
{
    public int X = x, Y = y;
}

readonly record struct Cell(int X, int Y);
```

```text output
False
True
```

Обычный класс сравнивается по ссылке: два объекта разные, даже если поля совпали. У `record` компилятор сам написал `Equals` и `GetHashCode` по всем полям. Для ключа из нескольких значений подойдёт и кортеж: `Dictionary<(int, int), string>`.

## Договор из одного правила

Если ключи равны, их хеши обязаны совпасть. Обратное не требуется: одинаковый хеш у разных ключей — обычная коллизия.

```order alg-q-191
Что делает словарь, когда ищет ключ?
1. вычисляет GetHashCode ключа
2. выбирает корзину по хешу
3. сравнивает хеши записей в корзине с хешем ключа
4. для совпавших вызывает Equals
5. возвращает значение или говорит, что ключа нет
> Когда хеши разные, до `Equals` дело не доходит. Поэтому переопределить только `Equals` недостаточно.
```

```bug alg-q-192
`Equals` переопределён, а клетка всё равно не находится. Какая строка нарушает договор?
---
class Cell(int x, int y)
{
    public override bool Equals(object? other) =>
        other is Cell c && c.X == X && c.Y == Y;
    public override int GetHashCode() =>
        base.GetHashCode(); <-
    public int X => x;
    public int Y => y;
}
> Базовый хеш свой у каждого объекта: равные клетки получают разные числа и попадают в разные корзины. Нужно `HashCode.Combine(X, Y)`.
```

## Своё правило

Иногда ключ менять не хочется, а правило нужно другое. Его передают словарю отдельно:

```csharp run
using System.Collections.Generic;

var panels = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
foreach (string label in new[] { "A-7", "a-7", "B-1" })
    panels[label] = panels.GetValueOrDefault(label) + 1;
foreach (var (label, count) in panels)
    Console.WriteLine($"{label}: {count}");
```

```text output
A-7: 2
B-1: 1
```

Для своего типа пишут класс с `IEqualityComparer<T>`: в нём те же два метода и тот же договор. Например, для правила «без учёта пробелов» и `Equals`, и `GetHashCode` должны работать с очищенной строкой.

```quiz alg-q-193
Компаратор считает равными числа с одинаковым остатком от деления на 10. Какой хеш верен?
- [x] `x % 10`
- [ ] `x`
- [ ] `x / 10`
> У 3 и 13 хеш обязан совпасть. Вариант `return 0` тоже верен по договору, но все ключи окажутся в одной корзине.
```

## Ключ, который изменился

```predict alg-q-194
Ключ лежит в словаре, а потом у него поменяли поле. Найдётся ли он?
---
using System.Collections.Generic;

var key = new Point { X = 1 };
var map = new Dictionary<Point, string> { [key] = "мост" };
key.X = 2;
Console.WriteLine(map.ContainsKey(key));
Console.WriteLine(map.Count);

record Point
{
    public int X { get; set; }
}
= False
= 1
> Хеш посчитали при добавлении. Новый хеш ведёт в другую корзину, а запись осталась в старой. Поэтому ключи делают неизменяемыми.
```

```compare csharp
record Cell(int X, int Y);
=== python
@dataclass(frozen=True)
class Cell:
    x: int
    y: int
> Без `frozen=True` ключом такой объект не станет. Часто хватает пары `(x, y)`.
=== javascript typescript
const key = `${x},${y}`;
> Объекты сравнивают по ссылке, поэтому ключом делают строку.
=== java
record Cell(int x, int y) {}
> Как в C#: равенство и хеш готовы.
=== kotlin
data class Cell(val x: Int, val y: Int)
> В равенстве участвуют только поля из скобок.
=== c cpp
bool operator==(const Cell&) const = default;
> Равенство можно получить даром, а хеш для `unordered_map` пишут сами.
=== php
$key = "$x,$y";
> Ключом массива бывают только числа и строки.
=== go
type Cell struct { X, Y int }
> Структура из простых полей сразу годится в ключи.
=== swift
struct Cell: Hashable { let x, y: Int }
> Достаточно назвать договор, остальное допишет компилятор.
=== rust
#[derive(PartialEq, Eq, Hash)]
struct Cell { x: i32, y: i32 }
> То же самое, только договоров три.
```

```work
Почему кэш не помогает
Кэш включили, а в базу ходят так же часто. Ключом был объект без своего равенства: каждый новый ключ считался незнакомым. Проверяют долей попаданий. Если она около нуля, первым делом смотрят на ключ, лучше всего сделать его записью.
```

## Что запомнить

- Равные ключи обязаны иметь равные хеши.
- Для составного ключа бери `record struct` или кортеж.
- Поля ключа не меняют, пока он лежит в словаре.
