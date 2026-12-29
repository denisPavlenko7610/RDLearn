# SRP: одна причина для изменения

Ты научишься делить класс по тому, кто просит его менять.

## Архив Горизонта

Отчёт о кислороде просили менять и инженеры, и бухгалтерия, и каждая правка задевала другую.

## Две причины в одном классе

```csharp run
var report = new Report(new[] { 4, 6 });
Console.WriteLine(report.Export());

class Report(int[] values)
{
    public string Export()
    {
        int sum = 0;
        foreach (var v in values)
            sum += v;
        return $"total={sum}";
    }
}
```

```text output
total=10
```

Расчёт меняют инженеры, формат — те, кто читает отчёт.

## Расчёт и экспорт

```csharp run
var totals = new Totals(new[] { 4, 6 });
Console.WriteLine(new TextExport().Write(totals.Sum()));
Console.WriteLine(new CsvExport().Write(totals.Sum()));

class Totals(int[] values)
{
    public int Sum()
    {
        int sum = 0;
        foreach (var v in values)
            sum += v;
        return sum;
    }
}

class TextExport
{
    public string Write(int total) => $"total={total}";
}

class CsvExport
{
    public string Write(int total) => $"total;{total}";
}
```

```text output
total=10
total;10
```

Новый формат добавили, не трогая расчёт.

```quiz dp-q-021
Как SRP понимает «одну ответственность»?
- [x] Одна причина для изменения
- [ ] Один метод в классе
- [ ] Один файл в проекте
> Разные заказчики изменений — разные классы.
```

```text
Program → Totals
Program → TextExport, CsvExport
Экспорт не знает, как считали сумму
```

## Компромисс

Слишком мелкое деление заставляет прыгать по файлам. Делят там, где причины изменений действительно разные.

```quiz dp-q-022
Что сломается, если формат и расчёт в одном методе?
- [x] Правка формата рискует изменить расчёт
- [ ] Программа перестанет компилироваться
- [ ] Числа станут строками
> Изменения задевают соседей.
```

## Что запомнить

- Ответственность — это причина изменения.
- Формат отделяют от расчёта.
- Не дроби без причины.
