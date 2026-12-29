# Prototype

Ты научишься копировать настроенный объект так, чтобы копия не портила оригинал.

## Архив Горизонта

Новый отчёт копировали из шаблона, а правка в нём меняла и шаблон.

## Копия только сверху

```csharp run
using System.Collections.Generic;

var template = new Document("шаблон", new List<string> { "заголовок" });
var copy = template with { };
copy.Lines.Add("текст");
Console.WriteLine(template.Lines.Count);

record Document(string Name, List<string> Lines);
```

```text output
2
```

`with` делает **поверхностную** копию: список общий у обоих.

## Глубокая копия

```csharp run
using System.Collections.Generic;

var template = new Document("шаблон", new List<string> { "заголовок" });
var copy = template.DeepCopy();
copy.Lines.Add("текст");
Console.WriteLine($"{template.Lines.Count} {copy.Lines.Count}");

record Document(string Name, List<string> Lines)
{
    public Document DeepCopy() => this with { Lines = new List<string>(Lines) };
}
```

```text output
1 2
```

Для каждого изменяемого поля нужно решить: общее оно или своё.

```quiz dp-q-121
Что копирует `with` у записи со списком?
- [x] Ссылку на тот же список
- [ ] Новый список с копиями строк
- [ ] Ничего не копирует
> Поверхностная копия делит объекты.
```

```text
template → Lines ← copy (поверхностная)
template → Lines₁, copy → Lines₂ (глубокая)
```

## Компромисс

Неизменяемые коллекции снимают вопрос: их можно спокойно делить. Отдельный паттерн нужен, когда настройка объекта дороже, чем копирование.

```quiz dp-q-122
Когда поверхностной копии достаточно?
- [x] Когда поля неизменяемые
- [ ] Когда список меняют в копии
- [ ] Всегда
> Делить можно то, что не меняется.
```

## Что запомнить

- Поверхностная копия делит вложенные объекты.
- Глубокую пишут сами.
- Неизменяемое можно не копировать.
