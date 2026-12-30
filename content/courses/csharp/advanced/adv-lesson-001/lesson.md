# Равенство и GetHashCode

Коллекции решают, одинаковы ли два объекта, по двум методам сразу. Если методы не договорились, элемент теряется или хранится дважды.

## Архив Горизонта

Карта станции хранила клетку (1, 2) дважды. Коллекция считала два одинаковых набора координат разными объектами.

## Два объекта, одни координаты

```csharp run
using System.Collections.Generic;

var cells = new HashSet<Cell>();
cells.Add(new Cell(1, 2));
cells.Add(new Cell(1, 2));
Console.WriteLine(cells.Count);

class Cell(int x, int y)
{
    public int X { get; } = x;
    public int Y { get; } = y;
}
```

```text output
2
```

Обычный класс сравнивается по ссылке: два `new` дают два разных объекта. `record` сравнивает значения сам. Если тип изменить нельзя, правило сравнения передают снаружи.

## Свой IEqualityComparer

```csharp run
using System.Collections.Generic;

var names = new HashSet<string>(new IgnoreCase());
names.Add("North");
names.Add("NORTH");
Console.WriteLine(names.Count);

class IgnoreCase : IEqualityComparer<string>
{
    public bool Equals(string? a, string? b) => StringComparer.OrdinalIgnoreCase.Equals(a, b);
    public int GetHashCode(string value) => StringComparer.OrdinalIgnoreCase.GetHashCode(value);
}
```

```text output
1
```

Договор один: если `Equals` вернул true, хеши должны совпадать. Коллекция сначала ищет по хешу и только потом вызывает `Equals`. Если хеши разные, равные значения она не встретит.

```quiz csa-q-011
Два значения равны по Equals. Что обязательно для GetHashCode?
- [x] Он возвращает для них одно число
- [ ] Он возвращает для них разные числа
- [ ] Он возвращает ноль
> Иначе коллекция будет искать их в разных местах.
```

## Цена коллизий

Обратное неверно: у разных значений хеш может совпасть. Это коллизия, и она стоит времени.

```csharp run
using System.Collections.Generic;

var good = new Counting(spread: true);
var bad = new Counting(spread: false);
var first = new HashSet<int>(good);
var second = new HashSet<int>(bad);
for (int i = 0; i < 100; i++)
{
    first.Add(i);
    second.Add(i);
}
Console.WriteLine(good.Calls);
Console.WriteLine(bad.Calls > 1000);

class Counting(bool spread) : IEqualityComparer<int>
{
    public int Calls;
    public bool Equals(int a, int b)
    {
        Calls++;
        return a == b;
    }
    public int GetHashCode(int value) => spread ? value : 0;
}
```

```text output
0
True
```

Постоянный хеш не нарушает договор, но все элементы оказываются в одной цепочке. Каждое добавление перебирает её целиком, и работа растёт квадратично. Счётчик вызовов показывает это без секундомера.

## Типичная ошибка

Ключ изменили после добавления в коллекцию. Хеш стал другим, а элемент лежит по старому.

```csharp run
using System.Collections.Generic;

var key = new Tag { Code = 1 };
var set = new HashSet<Tag> { key };
key.Code = 2;
Console.WriteLine(set.Contains(key));

class Tag
{
    public int Code;
    public override bool Equals(object? other) => other is Tag tag && tag.Code == Code;
    public override int GetHashCode() => Code;
}
```

```text output
False
```

```quiz csa-q-012
Как избежать потерянного ключа?
- [x] Сравнивать и хешировать по неизменяемым данным
- [ ] Вызывать Contains дважды
- [ ] Заменить HashSet на Dictionary
> Словарь потеряет изменённый ключ точно так же.
```

```pairs csa-q-013
Соедини нарушение и его последствие.
Equals равен, а хеши разные = в HashSet лежат два одинаковых элемента
хеш всегда 0 = всё верно, но поиск перебирает элементы
ключ изменили после добавления = Contains его больше не находит
> Первое и третье ломают ответ, второе — только скорость.
```

## Ограничения

Не сохраняй значения `GetHashCode` в файл и не показывай их как идентификатор: для строк они различаются между запусками программы.

```work
Пишут редко, ломают часто
Свой `GetHashCode` в проектах почти не пишут: `record` делает это сам. А ломают его, когда добавляют в класс поле и забывают про равенство. Поэтому там, где он всё-таки свой, рядом лежит тест: два одинаковых объекта, один хеш, одна запись в наборе.
```

## Что запомнить

- Равные значения дают равные хеши.
- Плохой хеш превращает быстрый поиск в перебор.
- Данные ключа не меняют, пока он в коллекции.
