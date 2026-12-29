# Memento

Ты научишься сохранять состояние объекта и возвращаться к нему.

## Архив Горизонта

Редактор журнала не умел откатывать правки: старый текст просто перезаписывался.

## Снимок

Объект сам создаёт снимок и сам из него восстанавливается. Тот, кто хранит снимки, в них не заглядывает.

```csharp run
using System.Collections.Generic;

var editor = new Editor();
var history = new Stack<Snapshot>();

editor.Text = "черновик";
history.Push(editor.Save());
editor.Text = "черновик с ошибкой";
editor.Restore(history.Pop());
Console.WriteLine(editor.Text);

record Snapshot(string Text);

class Editor
{
    public string Text = "";
    public Snapshot Save() => new(Text);
    public void Restore(Snapshot snapshot) => Text = snapshot.Text;
}
```

```text output
черновик
```

Неизменяемая запись подходит для снимка: после создания её никто не испортит.

## Снимок должен быть независимым

```csharp run
using System.Collections.Generic;

var list = new TaskList();
list.Add("проверить шлюз");
var snapshot = list.Save();
list.Add("заменить фильтр");
Console.WriteLine(snapshot.Items.Count);

record Snapshot(IReadOnlyList<string> Items);

class TaskList
{
    private readonly List<string> items = new();
    public void Add(string item) => items.Add(item);
    public Snapshot Save() => new(items.ToArray());
}
```

```text output
1
```

`ToArray` копирует список. Без копии снимок менялся бы вместе с оригиналом.

```quiz dp-q-261
Почему снимок списка делают копией?
- [x] Иначе дальнейшие изменения попадут в снимок
- [ ] Иначе список нельзя читать
- [ ] Чтобы он занимал меньше памяти
> Ссылка указывает на тот же список.
```

```text
Editor → Snapshot (создаёт и читает)
History → Stack<Snapshot> (только хранит)
```

## Компромисс

Снимки занимают память. Для больших состояний хранят изменения или ограничивают длину истории.

```quiz dp-q-262
Кто читает содержимое снимка?
- [x] Только объект, создавший его
- [ ] Тот, кто хранит историю
- [ ] Любой вызывающий код
> Хранитель лишь передаёт снимок обратно.
```

## Что запомнить

- Снимок неизменяемый и независимый.
- История хранит, но не разбирает.
- Глубину истории ограничивают.
