# Prototype: копия вместо создания

Проще скопировать готовый объект и поправить пару полей, чем собирать новый с нуля. Если, конечно, копия действительно отдельная.

## Архив Горизонта

Новый отчёт сделали из шаблона и дописали в него три раздела. На следующий день эти разделы нашлись и в шаблоне.

## Копия, которая не копия

```csharp run
var template = new Document { Title = "Шаблон" };
var copy = template;
copy.Title = "Отчёт";
Console.WriteLine(template.Title);

class Document
{
    public string Title { get; set; } = "";
}
```

```text output
Отчёт
```

Присваивание копирует ссылку, а объект остаётся один. Нужен метод, который создаёт новый.

Паттерн Prototype: объект умеет создавать свою копию сам, и новые объекты делают из готового образца. Вызывающему не нужно знать ни класс, ни закрытые поля.

## Поверхностная копия

```csharp run
using System.Collections.Generic;

var template = new Document { Title = "Шаблон", Sections = { "итоги" } };
var copy = template.Clone();
copy.Title = "Отчёт";
copy.Sections.Add("графики");
Console.WriteLine($"{template.Title}: {string.Join(", ", template.Sections)}");

class Document
{
    public string Title { get; set; } = "";
    public List<string> Sections { get; set; } = new();
    public Document Clone() => (Document)MemberwiseClone();
}
```

```text output
Шаблон: итоги, графики
```

Заголовки разошлись, а список общий. `MemberwiseClone` копирует значения полей. Для списка значение поля — это ссылка, поэтому обе копии указывают на один список. Такую копию называют поверхностной.

```diagram
template | шаблон документа | Prototype
  Title = "Шаблон"
copy | поверхностная копия
  Title = "Отчёт"

List <data> | один на двоих
  "итоги", "графики"
---
template -> List: Sections
copy -> List: Sections
---
1. template > List: У шаблона есть список разделов: «итоги».
2. copy > List: `MemberwiseClone` скопировал ссылку, поэтому список у копии тот же самый.
3. copy: Заголовок у копии свой: ему присвоили новую строку, шаблон не изменился.
4. copy > List: А «графики» добавили в общий список, и они появились в обоих документах.
> Поверхностная копия повторяет ссылки, а не то, на что они указывают.
```

```predict dp-q-123
Запись копируют через `with`. Что напечатает программа?
---
using System.Collections.Generic;

var first = new Plan("смена", new List<string> { "обход" });
var second = first with { Name = "ночь" };
second.Steps.Add("связь");
Console.WriteLine($"{first.Name} {first.Steps.Count}");

record Plan(string Name, List<string> Steps);
= смена 2
> `with` тоже делает поверхностную копию. Имя заменили, а список остался общим.
```

## Глубокая копия

Глубокая копия создаёт заново и вложенные изменяемые объекты:

```csharp run
using System.Collections.Generic;

var template = new Document { Title = "Шаблон", Sections = { "итоги" } };
var copy = template.Clone();
copy.Sections.Add("графики");
Console.WriteLine(string.Join(", ", template.Sections));
Console.WriteLine(string.Join(", ", copy.Sections));

class Document
{
    public string Title { get; set; } = "";
    public List<string> Sections { get; set; } = new();

    public Document Clone() => new()
    {
        Title = Title,
        Sections = new List<string>(Sections)
    };
}
```

```text output
итоги
итоги, графики
```

Строки копировать не пришлось: они неизменяемы, делить их безопасно.

```quiz dp-q-124
В списке лежат изменяемые объекты `Section`. Достаточно ли `new List<Section>(Sections)`?
- [x] Нет: список новый, но объекты внутри общие
- [ ] Да: новый список копирует всё содержимое
- [ ] Да, если класс `Section` закрытый
> Копировать нужно каждый изменяемый уровень: `Sections.Select(s => s.Clone()).ToList()`.
```

Готовый интерфейс `ICloneable` в новом коде не советуют использовать: он не говорит, глубокая копия или поверхностная, и возвращает `object`. Лучше свой метод с понятным именем, например `DeepClone`.

Если все части неизменяемы, глубокая копия вообще не нужна: `with` хватает.

```work
Копия настроек, которая менялась у всех
Классическая находка: в игре босс получил удвоенный урон, и такой же урон получили все остальные. Настройки были общим объектом, а код менял их, думая, что держит копию. Поэтому общие данные делают неизменяемыми, а для правок явно создают новый объект.
```

## Что запомнить

- Присваивание копирует ссылку, а не объект.
- `MemberwiseClone` и `with` делают поверхностную копию.
- Изменяемые вложенные части копируют отдельно.
