# ISP: маленькие интерфейсы

Ты научишься не заставлять класс реализовывать то, чего он не умеет.

## Архив Горизонта

Простой принтер «умел» сканировать: метод был, но бросал исключение.

## Один большой интерфейс

```csharp run
var printer = new Printer();
printer.Print("отчёт");
try
{
    printer.Scan();
}
catch (NotSupportedException)
{
    Console.WriteLine("не умею");
}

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

```text output
печать: отчёт
не умею
```

Ошибка видна только во время работы.

## Разделить по клиентам

```csharp run
var printer = new Printer();
var combo = new Combo();
Show(printer);
Show(combo);
Copy(combo);

static void Show(IPrinter device) => device.Print("отчёт");
static void Copy(IScanner device) => Console.WriteLine(device.Scan());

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
    public string Scan() => "скан готов";
}
```

```text output
принтер: отчёт
комбайн: отчёт
скан готов
```

Компилятор не даст передать принтер туда, где нужен сканер.

```quiz dp-q-051
Что говорит ISP?
- [x] Клиент не должен зависеть от ненужных методов
- [ ] Интерфейс должен иметь один метод всегда
- [ ] Классам нельзя реализовать два интерфейса
> Интерфейс определяют по потребности клиента.
```

```text
Show → IPrinter ← Printer, Combo
Copy → IScanner ← Combo
```

## Компромисс

Много крошечных интерфейсов тоже мешает. Группируют то, чем клиенты пользуются вместе.

```quiz dp-q-052
Как понять, что интерфейс слишком большой?
- [x] Реализации бросают NotSupportedException
- [ ] В нём два метода
- [ ] Его реализуют два класса
> Реализация не может выполнить обещанное.
```

## Что запомнить

- Интерфейс строят от клиента.
- Ненужные методы выносят.
- Ошибки лучше ловить при компиляции.
