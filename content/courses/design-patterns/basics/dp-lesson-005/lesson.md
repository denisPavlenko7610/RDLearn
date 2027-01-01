# ISP: маленькие интерфейсы

Интерфейс обещает больше, чем умеет класс, и приходится писать методы-заглушки. Найдём, где разрезать.

## Архив Горизонта

Простой принтер «умел» сканировать: метод у него был. На вызов он отвечал исключением, и копия протокола пропала.

## Заглушка вместо ответа

```csharp run crash
IMachine device = new Printer();
device.Print("отчёт");
device.Scan();

interface IMachine
{
    void Print(string text);
    void Scan();
}

class Printer : IMachine
{
    public void Print(string text) => Console.WriteLine($"печать: {text}");
    public void Scan() => throw new NotSupportedException();
}
```

Компилятор доволен: `Printer` реализует все методы. Ошибка обнаружилась только при работе. ISP, принцип разделения интерфейсов, говорит: код не должен зависеть от методов, которыми он не пользуется.

## Режем по клиентам

Клиент здесь — код, который вызывает интерфейс. Один печатает, другой сканирует. Это и есть линия разреза.

```csharp run
var printer = new Printer();
var combo = new Combo();
PrintReport(printer);
PrintReport(combo);
Copy(combo, printer);

static void PrintReport(IPrinter device) => device.Print("отчёт");
static void Copy(IScanner from, IPrinter to) => to.Print(from.Scan());

interface IPrinter
{
    void Print(string text);
}

interface IScanner
{
    string Scan();
}

class Printer : IPrinter
{
    public void Print(string text) => Console.WriteLine($"принтер: {text}");
}

class Combo : IPrinter, IScanner
{
    public void Print(string text) => Console.WriteLine($"комбайн: {text}");
    public string Scan() => "скан протокола";
}
```

```text output
принтер: отчёт
комбайн: отчёт
принтер: скан протокола
```

```diagram
PrintReport <actor> | печатает отчёт
Copy <actor> | копирует протокол

IPrinter <interface>
  Print(text)
IScanner <interface>
  Scan()

Printer | простой принтер
Combo | комбайн
---
PrintReport -> IPrinter
Copy -> IPrinter
Copy -> IScanner
Printer => IPrinter
Combo => IPrinter
Combo => IScanner
---
1. PrintReport > IPrinter: Отчёту нужна только печать, другого он и не просит.
2. Copy > IScanner: Копированию нужен сканер…
3. Copy > IPrinter: …и печать. Каждую способность просят отдельно.
4. Printer > IPrinter: Простой принтер обещает только печать, заглушка для `Scan` ему не нужна.
> Разрез проходит по клиентам: каждый видит ровно те методы, которые вызывает.
```

Класс может реализовать сколько угодно интерфейсов. А `Copy` просит ровно то, что использует, и принтер вместо сканера ему уже не передать.

```csharp run broken
Copy(new Printer());

static void Copy(IScanner device) => Console.WriteLine(device.Scan());

interface IScanner
{
    string Scan();
}

class Printer
{
    public void Print(string text) => Console.WriteLine(text);
}
```

Ошибка переехала из ночной смены в компилятор. Чтобы программа собралась, передай устройство, которое умеет сканировать.

```fill dp-q-053
Метод только читает остаток. Какой параметр ему подходит лучше всего?
---
Show(new Tank());

static void Show([[IReadOnlyLevel|IPump|Tank]] source) => Console.WriteLine(source.Level);

interface IReadOnlyLevel { int Level { get; } }
interface IPump { void Fill(int litres); }

class Tank : IReadOnlyLevel, IPump
{
    public int Level { get; private set; } = 40;
    public void Fill(int litres) => Level += litres;
}
> `Tank` тоже скомпилировался бы, но разрешил бы методу менять уровень. Узкий интерфейс говорит читателю: здесь только смотрят.
```

Так устроена и сама библиотека .NET: методу, который только перебирает, хватает `IEnumerable<T>`, а не `List<T>`.

```quiz dp-q-054
Все клиенты всегда вызывают `Open`, `Read` и `Close` вместе. Нужны ли три интерфейса?
- [x] Нет: их используют вместе, значит, это один интерфейс
- [ ] Да: в интерфейсе должен быть один метод
- [ ] Да: иначе класс нельзя будет протестировать
> Размер определяют не числом методов, а тем, кто чем пользуется. Лишнее дробление заставит передавать три параметра вместо одного.
```

## Какие права нужны экрану

Экран оператора только показывает уровень топлива. Передай ему источник показаний gauge с одним доступным действием — чтением уровня.

```compare aspnet
IResult Read(IReadOnlyLevel gauge) => Results.Ok(gauge.Level);
=== express
const read = getLevel => (req, res) => res.json(getLevel());
> Передай функцию чтения. У обработчика нет ссылки на насос, поэтому он не сможет вызвать fill.
=== fastapi
def read(level: int = Depends(get_level)):
    return level
> Зависимость передаёт уже прочитанное число. Экрану не нужны методы бака.
=== django
def read(request, get_level):
    return JsonResponse({"level": get_level()})
> Функцию чтения можно передать как дополнительный аргумент представления при настройке маршрута.
=== spring
ResponseEntity<Integer> read(ReadOnlyLevel gauge) {
    return ResponseEntity.ok(gauge.level());
}
> Это вспомогательный метод контроллера. Узкий тип параметра доступен и баку, и отдельному датчику.
```

```work
Интерфейс на двадцать методов
Его замечают в тестах: чтобы проверить один вызов, приходится делать подделку с двадцатью методами. Хороший знак, когда подделка пишется в три строки. Делят такой интерфейс постепенно: новый маленький интерфейс, старый наследует его, а клиенты по одному переходят.
```

## Что запомнить

- Интерфейс строят от клиента, а не от возможностей класса.
- Заглушка с `NotSupportedException` — признак лишнего метода.
- Методы, которые нужны вместе, остаются вместе.
