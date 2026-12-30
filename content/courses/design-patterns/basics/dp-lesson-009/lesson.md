# Factory Method: кто создаёт объект

Выбор «какой класс создать» расползается по программе быстрее, чем кажется. Соберём его в одном месте.

## Архив Горизонта

Отчёт сохраняли из трёх мест, и в каждом стоял свой `if` с выбором формата. Новый формат добавили в два.

## Один и тот же if

```csharp run
Save("csv", 12);
Send("csv", 12);

static void Save(string format, int total)
{
    if (format == "csv") Console.WriteLine("файл: " + new CsvExporter().Export(total));
    else Console.WriteLine("файл: " + new TextExporter().Export(total));
}

static void Send(string format, int total)
{
    if (format == "csv") Console.WriteLine("почта: " + new CsvExporter().Export(total));
    else Console.WriteLine("почта: " + new TextExporter().Export(total));
}

class CsvExporter { public string Export(int total) => $"total;{total}"; }
class TextExporter { public string Export(int total) => $"total={total}"; }
```

```text output
файл: total;12
почта: total;12
```

Добавишь JSON — придётся найти все такие `if`. Компилятор не напомнит о пропущенном.

## Простая фабрика

Сначала дадим экспортёрам общий интерфейс, а выбор спрячем в метод.

```csharp run
foreach (string format in new[] { "csv", "text" })
    Console.WriteLine(Exporters.Create(format).Export(12));

static class Exporters
{
    public static IExporter Create(string format) => format switch
    {
        "csv" => new CsvExporter(),
        "text" => new TextExporter(),
        _ => throw new ArgumentException($"неизвестный формат: {format}")
    };
}

interface IExporter
{
    string Export(int total);
}

class CsvExporter : IExporter
{
    public string Export(int total) => $"total;{total}";
}

class TextExporter : IExporter
{
    public string Export(int total) => $"total={total}";
}
```

```text output
total;12
total=12
```

Вызывающий код знает только `IExporter`. Неизвестный формат — громкая ошибка, а не тихий выбор первого попавшегося. Такой метод называют **простой фабрикой**.

```quiz dp-q-093
Почему фабрика бросает исключение, а не возвращает `null` для неизвестного формата?
- [x] Ошибка видна сразу и там, где её допустили
- [ ] Интерфейс не может быть `null`
- [ ] Исключения работают быстрее
> С `null` программа упала бы позже, на вызове `Export`, и причину пришлось бы искать.
```

## Factory Method — решает наследник

В каталоге паттернов Factory Method устроен иначе. Базовый класс описывает общий порядок работы, а какой объект создать, решает наследник в переопределённом методе.

```csharp run
ReportJob[] jobs = { new CsvJob(), new TextJob() };
foreach (var job in jobs)
    job.Run(12);

abstract class ReportJob
{
    protected abstract IExporter CreateExporter();

    public void Run(int total)
    {
        var exporter = CreateExporter();
        Console.WriteLine($"готово: {exporter.Export(total)}");
    }
}

class CsvJob : ReportJob
{
    protected override IExporter CreateExporter() => new CsvExporter();
}

class TextJob : ReportJob
{
    protected override IExporter CreateExporter() => new TextExporter();
}

interface IExporter { string Export(int total); }
class CsvExporter : IExporter { public string Export(int total) => $"total;{total}"; }
class TextExporter : IExporter { public string Export(int total) => $"total={total}"; }
```

```text output
готово: total;12
готово: total=12
```

```diagram
ReportJob <abstract> | общий порядок | Creator
  Run(total)
  CreateExporter()
IExporter <interface> | умеет писать отчёт | Product
  Export(total)

CsvJob | отчёт для таблицы
TextJob | отчёт для чтения
CsvExporter | total;12
TextExporter | total=12
---
ReportJob -> IExporter: вызывает
CsvJob => ReportJob
TextJob => ReportJob
CsvExporter => IExporter
TextExporter => IExporter
---
1. ReportJob: `Run` знает порядок: получить экспортёр, написать отчёт. Какой именно экспортёр, здесь неизвестно.
2. CsvJob > ReportJob: Наследник `CsvJob` переопределяет `CreateExporter` и отдаёт `CsvExporter`.
3. ReportJob > IExporter: Базовый класс вызывает `Export` через договор и получает `total;12`.
> Порядок работы общий, а решение «кого создать» принимает наследник.
```

```pairs
Соедини приём и его признак.
new в вызывающем коде = класс известен заранее и не меняется
простая фабрика = один метод выбирает класс по данным
Factory Method = наследник решает, что создаст базовый класс
> На собеседовании часто просят именно разницу между вторым и третьим.
```

```quiz dp-q-094
Класс один, создаётся в одном месте, выбора нет. Что взять?
- [x] Обычный `new`
- [ ] Простую фабрику, чтобы спрятать `new`
- [ ] Factory Method с одним наследником
> Фабрика окупается, когда есть выбор или создание требует нескольких шагов.
```

```compare unity
Enemy Create(EnemyKind kind) => Instantiate(prefabs[kind]);
=== unreal
GetWorld()->SpawnActor<AEnemy>(EnemyClasses[Kind], Transform);
> Класс врага приходит из настроек, а не из `switch`.
=== godot
add_child(enemy_scenes[kind].instantiate())
> Готовая сцена работает фабрикой сама по себе.
=== roblox
enemyModels[kind]:Clone().Parent = workspace
> Образец лежит в хранилище, фабрика его копирует.
```

```work
Фабрика это чаще всего словарь
В живом коде Factory Method с наследниками встречается редко. Обычно есть словарь «вид → как создать» или пара строк в контейнере зависимостей. Слово «Factory» в имени класса при этом остаётся: по нему сразу понятно, что объекты рождаются здесь.
```

## Что запомнить

- Фабрика собирает выбор класса в одном месте.
- Factory Method отдаёт этот выбор наследнику.
- Без выбора хватает `new`.
