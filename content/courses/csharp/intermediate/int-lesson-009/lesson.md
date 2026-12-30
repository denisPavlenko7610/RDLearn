# Switch-выражения: кортежи, when и полнота

Когда решение зависит сразу от двух признаков, вложенные `if` быстро путаются. Switch-выражение записывает его таблицей.

## Архив Горизонта

Станции меняются энергией. Кто отдаёт, а кто получает, зависит и от запаса, и от погоды. Правила рассказывают устно, и каждая смена помнит их немного по-своему.

## Два признака сразу

```csharp run
Console.WriteLine(Decide(90, true));
Console.WriteLine(Decide(90, false));
Console.WriteLine(Decide(20, true));

static string Decide(int stock, bool storm) => (stock, storm) switch
{
    (< 30, _) => "receive",
    (_, true) => "hold",
    _ => "share"
};
```

```text output
hold
share
receive
```

Кортеж `(stock, storm)` собран на ходу. `_` значит «неважно». Строки проверяются сверху вниз, первая подходящая даёт ответ.

## Условие, которое не описать образцом

```csharp run
Console.WriteLine(Compare(5, 9));
Console.WriteLine(Compare(9, 5));
Console.WriteLine(Compare(7, 7));

static string Compare(int here, int there) => (here, there) switch
{
    var (a, b) when a > b => "send",
    var (a, b) when a < b => "ask",
    _ => "even"
};
```

```text output
ask
send
even
```

`when` добавляет обычное условие. Он нужен, когда сравнивают значения между собой, а не с константой.

```quiz csi-q-017
Строка `_ => "ok"` стоит первой, а после неё ещё три. Что произойдёт?
- [ ] Сработает самая точная строка
- [x] Программа не соберётся: до остальных строк очередь не дойдёт
- [ ] Выполнятся все четыре
> Компилятор видит недостижимые строки и сообщает об ошибке.
```

## Когда ничего не подошло

```csharp run crash
Console.WriteLine(Name((Mode)7));

static string Name(Mode mode) => mode switch
{
    Mode.Day => "day",
    Mode.Night => "night"
};

enum Mode { Day, Night }
```

Здесь будет `SwitchExpressionException`. О пропущенном значении перечисления компилятор предупреждает, поэтому `_ => "unknown"` ставят не всегда: молчаливый запасной ответ спрячет новый режим, который забыли описать. Если такого значения быть не должно, пиши `_ => throw new ArgumentOutOfRangeException(nameof(mode))`.

```predict csi-q-018
Что выведет программа?
---
int value = 15;
string size = value switch
{
    > 10 => "big",
    > 5 => "middle",
    _ => "small"
};
Console.WriteLine(size);
= big
> 15 подходит и под вторую строку, но первая сработала раньше.
```

```work
Молчаливый default
Добавили новый статус, забыли одно место, и ветка `_` тихо выдала старый ответ. Поэтому в `_` лучше бросать исключение, а не отвечать «на всякий случай». Тогда забытое место найдёт первый же тест, а не покупатель.
```

## Что запомнить

- Кортеж в `switch` превращает правила в таблицу.
- Порядок строк важен: частный случай выше общего.
- `_` скрывает забытые случаи, `throw` их показывает.
