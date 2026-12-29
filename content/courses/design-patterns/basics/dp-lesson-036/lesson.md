# CQRS

Ты научишься разделять операции, которые меняют данные, и операции, которые их читают.

## Архив Горизонта

Метод «получить отчёт» заодно помечал записи прочитанными, и повторный запрос давал другой ответ.

## Команда и запрос

**Команда** меняет состояние и мало что возвращает. **Запрос** только читает.

```csharp run
var store = new Store();
new AddCargo(store).Run("топливо");
new AddCargo(store).Run("вода");
var query = new CountCargo(store);
Console.WriteLine(query.Run());
Console.WriteLine(query.Run());

class Store
{
    public System.Collections.Generic.List<string> Items = new();
}

class AddCargo(Store store)
{
    public void Run(string name) => store.Items.Add(name);
}

class CountCargo(Store store)
{
    public int Run() => store.Items.Count;
}
```

```text output
2
2
```

Повторный запрос даёт тот же ответ.

```quiz dp-q-361
Что должен делать запрос?
- [x] Читать, не меняя состояние
- [ ] Менять и сразу возвращать
- [ ] Только удалять
> Тогда его безопасно повторять.
```

## Отдельная модель чтения

Для экрана удобна своя модель: уже посчитанные итоги.

```csharp run
using System.Collections.Generic;

var view = new Summary();
view.OnAdded("топливо");
view.OnAdded("топливо");
view.OnAdded("вода");
foreach (var (name, count) in view.Totals)
    Console.WriteLine($"{name}: {count}");

class Summary
{
    public SortedDictionary<string, int> Totals { get; } = new(StringComparer.Ordinal);

    public void OnAdded(string name) => Totals[name] = Totals.GetValueOrDefault(name) + 1;
}
```

```text output
вода: 1
топливо: 2
```

## Компромисс

CQRS не требует двух баз и не требует Event Sourcing. Две модели надо держать согласованными. Для простой формы это лишнее.

```quiz dp-q-362
Нужны ли для CQRS две базы данных?
- [x] Нет
- [ ] Да, обязательно
- [ ] Только для тестов
> Разделение начинается на уровне кода.
```

## Что запомнить

- Команды меняют, запросы читают.
- Модель чтения может отличаться.
- Не усложняй простую форму.
