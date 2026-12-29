# Builder

Ты научишься собирать объект с необязательными частями и проверять его целиком.

## Архив Горизонта

Запрос к датчику создавали конструктором из шести параметров, и три из них путали местами.

## Длинный конструктор

```csharp
var request = new Request("status", "GET", null, 30, true, false);
// что значат 30, true и false?
```

## Шаги с именами

```csharp run
var request = new RequestBuilder("status")
    .Timeout(5)
    .Header("lang", "ru")
    .Build();
Console.WriteLine(request);

record Request(string Path, int Seconds, string Headers);

class RequestBuilder(string path)
{
    private int seconds = 30;
    private string headers = "";

    public RequestBuilder Timeout(int value)
    {
        seconds = value;
        return this;
    }

    public RequestBuilder Header(string name, string value)
    {
        headers += $"{name}={value};";
        return this;
    }

    public Request Build()
    {
        if (string.IsNullOrWhiteSpace(path))
            throw new InvalidOperationException("Нужен путь");
        return new Request(path, seconds, headers);
    }
}
```

```text output
Request { Path = status, Seconds = 5, Headers = lang=ru; }
```

Значения по умолчанию в одном месте, а проверка выполняется в `Build`: неполный запрос не появляется.

```quiz dp-q-111
Где проверяют, что обязательные части заданы?
- [x] В методе Build
- [ ] В каждом вызывающем коде
- [ ] Нигде, это не нужно
> Тогда неверный объект не создаётся.
```

```text
RequestBuilder → Timeout, Header → Build() → Request
```

## Компромисс

Для двух параметров хватит конструктора с именованными аргументами или `required`-свойств. Строитель окупается, когда частей много и есть правила между ними.

```quiz dp-q-112
Когда строитель лишний?
- [x] Когда у объекта пара обязательных полей
- [ ] Когда много необязательных частей
- [ ] Когда есть проверки между частями
> Инициализатор проще.
```

## Что запомнить

- Каждый шаг имеет имя.
- Проверка в `Build`.
- Не нужен для простых объектов.
