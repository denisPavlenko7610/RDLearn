# readonly struct и защитные копии

Ты научишься замечать копии структур, из-за которых изменения пропадают.

## Архив Горизонта

Счётчик тревог вызывали каждый раз, а в отчёте стоял ноль.

## Изменение ушло в копию

```csharp run
var holder = new Holder();
holder.Counter.Increment();
holder.Counter.Increment();
Console.WriteLine(holder.Counter.Value);

class Holder
{
    public readonly Counter Counter;
}

struct Counter
{
    public int Value;
    public void Increment() => Value++;
}
```

```text output
0
```

Поле объявлено `readonly`, а метод структуры может менять её данные. Чтобы поле не изменилось, компилятор вызывает метод у временной копии. Такая копия называется защитной.

```quiz csa-q-031
Почему программа выводит 0?
- [x] Increment меняет временную копию структуры
- [ ] Increment не вызывается
- [ ] Поля структур всегда равны нулю
> readonly-поле защищается копированием.
```

## То же самое с in

```csharp run
var counter = new Counter();
Bump(in counter);
Console.WriteLine(counter.Value);

static void Bump(in Counter value) => value.Increment();

struct Counter
{
    public int Value;
    public void Increment() => Value++;
}
```

```text output
0
```

Параметр `in` передаётся по ссылке и доступен только для чтения. Для вызова метода изменяемой структуры компилятор снова делает копию. Ожидаемой экономии на копировании при этом нет.

## Неизменяемая структура

```csharp run
var start = new Cell(2, 3);
var next = start.Right();
Console.WriteLine($"{start.X} {next.X}");
Console.WriteLine(next == new Cell(3, 3));

readonly record struct Cell(int X, int Y)
{
    public Cell Right() => this with { X = X + 1 };
}
```

```text output
2 3
True
```

`readonly struct` обещает, что ни один метод не меняет поля, и компилятор это проверяет. Защитные копии не нужны, а «изменение» возвращает новое значение. `record struct` добавляет сравнение по значениям.

```quiz csa-q-032
Когда компилятору не нужна защитная копия при in?
- [x] Когда структура объявлена readonly
- [ ] Когда в структуре одно поле
- [ ] Когда параметр называется value
> readonly struct не может изменить себя.
```

## Ограничения

`in` полезен для крупных структур, и только вместе с `readonly`. Маленькие структуры дешевле передавать по значению. Выигрыш проверяют измерением.

## Что запомнить

- Изменяемая структура в `readonly`-поле меняется только в копии.
- `readonly struct` убирает защитные копии.
- Новое значение нужно сохранить.
