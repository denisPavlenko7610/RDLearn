# Service Locator

Ты научишься находить скрытые зависимости и делать их видимыми.

## Архив Горизонта

Конструктор класса был пустым, а тесты падали: внутри он доставал из глобального реестра пять сервисов.

## Реестр прячет нужды класса

```csharp run
using System.Collections.Generic;

Locator.Register("clock", "12:00");
var report = new Report();
Console.WriteLine(report.Build());

static class Locator
{
    private static readonly Dictionary<string, string> services = new();
    public static void Register(string key, string value) => services[key] = value;
    public static string Get(string key) => services[key];
}

class Report
{
    public string Build() => $"отчёт в {Locator.Get("clock")}";
}
```

```text output
отчёт в 12:00
```

По конструктору нельзя понять, что нужна запись «clock». Если её не добавили, ошибка появится только при вызове.

## Зависимости в сигнатуре

```csharp run
var report = new Report("12:00");
Console.WriteLine(report.Build());

class Report(string time)
{
    public string Build() => $"отчёт в {time}";
}
```

```text output
отчёт в 12:00
```

Теперь без времени объект не создать: компилятор напомнит.

```quiz dp-q-401
Чем плох Service Locator?
- [x] Скрывает, что нужно классу
- [ ] Медленно читает словарь
- [ ] Запрещает интерфейсы
> Зависимости не видны снаружи.
```

```text
Report → Locator → ?
Report(string time) → видно сразу
```

## Компромисс

Фабрика из контейнера в точке сборки — нормально. Проблема, когда сам класс вытягивает зависимости где угодно.

```quiz dp-q-402
Что даёт внедрение в конструктор?
- [x] Ошибка об отсутствии видна при компиляции
- [ ] Объекты создаются сами
- [ ] Меньше памяти
> Без аргумента объект не построить.
```

## Что запомнить

- Зависимости в конструкторе.
- Глобальный реестр — скрытые связи.
- Сборка объектов в одном месте.
