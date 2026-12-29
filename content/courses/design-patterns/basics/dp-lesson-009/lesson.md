# Factory Method

Ты научишься убирать из клиента выбор конкретного класса.

## Архив Горизонта

Отчёт сохраняли в трёх местах, и в каждом был свой `if` с выбором экспортёра.

## Выбор разбросан по коду

```csharp
var exporter = format == "csv" ? (IExporter)new CsvExporter() : new TextExporter();
// та же строка повторяется в других местах
```

## Фабричный метод

Базовый класс описывает работу, а какой объект создать, решает наследник.

```csharp run
ReportJob[] jobs = { new TextJob(), new CsvJob() };
foreach (var job in jobs)
    Console.WriteLine(job.Run(42));

interface IExporter
{
    string Export(int total);
}

class TextExporter : IExporter
{
    public string Export(int total) => $"total={total}";
}

class CsvExporter : IExporter
{
    public string Export(int total) => $"total;{total}";
}

abstract class ReportJob
{
    protected abstract IExporter CreateExporter();

    public string Run(int total) => CreateExporter().Export(total);
}

class TextJob : ReportJob
{
    protected override IExporter CreateExporter() => new TextExporter();
}

class CsvJob : ReportJob
{
    protected override IExporter CreateExporter() => new CsvExporter();
}
```

```text output
total=42
total;42
```

Клиент зовёт `Run` и не знает, какой экспортёр создан.

```quiz dp-q-091
Что решает наследник в Factory Method?
- [x] Какой объект создать
- [ ] Когда запустить программу
- [ ] Как называется интерфейс
> Алгоритм остаётся в базовом классе.
```

```text
ReportJob.Run → CreateExporter() → IExporter
TextJob и CsvJob переопределяют только создание
```

## Компромисс

Простой словарь функций или `switch` в одном месте часто заменяют всю иерархию. Метод-фабрика нужен, когда вокруг создания есть общий алгоритм.

```quiz dp-q-092
Когда хватит одного switch?
- [x] Когда выбор нужен в одном месте
- [ ] Когда общий алгоритм повторяется вокруг создания
- [ ] Когда типы добавляют плагинами
> Не строй иерархию без причины.
```

## Что запомнить

- Клиент работает с общим контрактом.
- Наследник отвечает за создание.
- Простой вариант сначала.
