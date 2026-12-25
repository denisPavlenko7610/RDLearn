# Массивы

Сохрани показания за всю неделю под одним именем и найди в них то, что нужно станции.

## Архив Горизонта

Дельта всю неделю присылала показания, а журнал хранил только последнее. Иона просит сохранить все семь: по ним видно, где она шла. Заводить семь переменных Мира отказывается.

## Один ящик, несколько ячеек

```csharp run
int[] readings = { 12, 9, 15 };

Console.WriteLine(readings[0]);
Console.WriteLine(readings[2]);
Console.WriteLine($"Total: {readings.Length}");
```

```text output
12
15
Total: 3
```

`int[]` — это массив: несколько целых чисел под одним именем. Номер ячейки называется индексом и пишется в квадратных скобках. Счёт идёт с нуля, поэтому в массиве из трёх чисел есть ячейки `0`, `1` и `2`. `Length` сообщает, сколько всего ячеек.

```quiz cs-q-010
Что выведет `readings[1]`, если `int[] readings = { 5, 7, 9 };`?
- [ ] `5`
- [x] `7`
- [ ] `9`
> Счёт начинается с нуля, поэтому `[1]` — вторая ячейка.
```

```predict cs-q-021
Что выведет программа?
---
int[] levels = { 4, 8, 15, 16 };
Console.WriteLine(levels[levels.Length - 1]);
= 16
> Ячеек четыре, индексы идут от 0 до 3. `Length - 1` — это 3, последняя ячейка.
```

## Обойти все ячейки

```csharp run
int[] readings = { 12, 9, 15 };
int sum = 0;

foreach (int reading in readings)
{
    sum += reading;
}

Console.WriteLine($"Sum: {sum}");

for (int i = 0; i < readings.Length; i++)
{
    Console.WriteLine($"Day {i + 1}: {readings[i]}");
}
```

```text output
Sum: 36
Day 1: 12
Day 2: 9
Day 3: 15
```

`foreach` по очереди кладёт каждое значение в `reading`. Бери его, когда номер не нужен. Если номер нужен, подойдёт `for`: переменная `i` идёт от нуля, пока меньше `Length`.

```fill cs-q-022
Выбери слово, чтобы цикл обошёл все значения массива.
---
int[] steps = { 3, 5 };

foreach (int step [[in|of|from]] steps)
{
    Console.WriteLine(step);
}
> В C# пишут `foreach (... in ...)`: взять каждое значение из массива.
```

## Выход за границу

Эта программа успеет вывести все три числа и упадёт с `IndexOutOfRangeException`: она обратилась к ячейке, которой нет.

```csharp run crash
int[] readings = { 12, 9, 15 };

for (int i = 0; i <= readings.Length; i++)
{
    Console.WriteLine(readings[i]);
}
```

Найди лишний знак в условии цикла и запусти программу снова.

## Что запомнить

- Массив хранит несколько значений одного типа, счёт ячеек начинается с нуля.
- Последний индекс равен `Length - 1`, поэтому в цикле пиши `i < Length`.
- `foreach` — когда нужны только значения, `for` — когда нужен и номер.

Подробнее: [массивы](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/arrays) и [оператор foreach](https://learn.microsoft.com/dotnet/csharp/language-reference/statements/iteration-statements#the-foreach-statement).
