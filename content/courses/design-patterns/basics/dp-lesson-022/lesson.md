# Command: действие как объект

Вызов метода нельзя положить в список, отменить или повторить через минуту. Объект — можно.

## Архив Горизонта

В журнале удалили не ту запись. Кнопка «Отменить» вернула последнюю добавленную, потому что помнила лишь одно действие.

## Действие, которое умеет вернуться

```csharp run
using System.Collections.Generic;

var text = new List<string> { "обход" };
ICommand add = new AddLine(text, "связь");
add.Execute();
Console.WriteLine(string.Join(", ", text));
add.Undo();
Console.WriteLine(string.Join(", ", text));

interface ICommand
{
    void Execute();
    void Undo();
}

class AddLine(List<string> lines, string line) : ICommand
{
    public void Execute() => lines.Add(line);
    public void Undo() => lines.RemoveAt(lines.Count - 1);
}
```

```text output
обход, связь
обход
```

Command — объект, в котором есть всё для выполнения действия: над чем, какое и с какими данными. Кнопка, клавиша и сценарий могут запустить одну и ту же команду.

```diagram
Кнопка «Отменить» <actor> | | Invoker
История <data> | стек команд
  Do(command)
  Undo()

ICommand <interface> | действие как объект | Command
  Execute()
  Undo()

AddLine | добавить строку
RemoveLine | удалить строку
  removed
---
Кнопка «Отменить» -> История: Undo()
История -> ICommand: последняя
AddLine => ICommand
RemoveLine => ICommand
---
1. История > ICommand: Команда выполняется и попадает в историю.
2. ICommand > RemoveLine: Удаляя строку, `RemoveLine` запоминает её в поле `removed`.
3. Кнопка «Отменить» > История: Нажали «Отменить». Кнопка не знает, что было последним.
4. История > ICommand: История достаёт верхнюю команду и вызывает её `Undo`: строка вернулась.
> Действие хранит всё, что нужно, чтобы выполнить его и вернуть обратно.
```

## История и отмена

Выполненные команды складывают в стек. `Undo` достаёт последнюю:

```csharp run
using System.Collections.Generic;

var lines = new List<string> { "обход", "связь" };
var history = new Stack<ICommand>();

Do(new RemoveLine(lines, 0));
Do(new RemoveLine(lines, 0));
Console.WriteLine($"строк: {lines.Count}");
while (history.Count > 0) history.Pop().Undo();
Console.WriteLine(string.Join(", ", lines));

void Do(ICommand command)
{
    command.Execute();
    history.Push(command);
}

interface ICommand { void Execute(); void Undo(); }

class RemoveLine(List<string> lines, int index) : ICommand
{
    private string removed = "";
    public void Execute()
    {
        removed = lines[index];
        lines.RemoveAt(index);
    }
    public void Undo() => lines.Insert(index, removed);
}
```

```text output
строк: 0
обход, связь
```

Чтобы вернуть удалённое, команда запоминает его до удаления. Без этого `Undo` не знал бы, что вставить.

```bug
После отмены громкость стала 0 вместо 70. Какая строка виновата?
---
class SetVolume(Player player, int value) : ICommand
{
    private int before;
    public void Execute() => player.Volume = value; <-
    public void Undo() => player.Volume = before;
}
> Прежнее значение нигде не сохранили, и `before` остался нулём. В `Execute` сначала нужно записать `before = player.Volume`.
```

## Повтор и новая ветка

Для «Повторить» нужен второй стек: отменённая команда переезжает в него.

```order
Что происходит, если отменить действие, а потом сделать новое?
1. команда уходит из истории в стек повтора
2. выполняется новая команда
3. новая команда попадает в историю
4. стек повтора очищается
> Старое «будущее» больше не подходит к изменившемуся тексту, поэтому повторить его нельзя.
```

```quiz dp-q-223
Какое действие нельзя честно отменить командой `Undo`?
- [x] Отправленное письмо
- [ ] Удаление строки из списка
- [ ] Перемещение фигуры
> Внешний эффект не вернуть. Для таких действий делают новое, исправляющее: второе письмо или возврат платежа.
```

```quiz dp-q-224
Кнопка просто запускает насос, ни отмены, ни очереди не нужно. Нужен ли класс-команда?
- [x] Нет: достаточно делегата `Action`
- [ ] Да: любое действие должно быть объектом
- [ ] Да: иначе кнопка узнает о насосе
> Делегат тоже отделяет кнопку от насоса. Класс нужен, когда у действия есть своё состояние: отмена, имя для журнала, сохранение.
```

```compare unity
history.Push(new Move(unit, target));
history.Peek().Do();
=== unreal
const FScopedTransaction Step(LOCTEXT("Move", "Move unit"));
> В редакторе Unreal отмену ведёт сам движок: достаточно открыть шаг.
=== godot
undo_redo.create_action("Move")
undo_redo.add_do_property(unit, "position", target)
undo_redo.add_undo_property(unit, "position", unit.position)
undo_redo.commit_action()
> `UndoRedo` уже готов: обе стороны действия записывают парой.
=== roblox
local step = ChangeHistoryService:TryBeginRecording("Move")
> Работает в плагинах студии, а в самой игре историю пишут руками.
```

```work
Команды переживают отключение
Действие, записанное объектом, можно сохранить и выполнить позже. Так работают игры с повтором боя, офлайн-режим в приложениях и очереди задач на сервере. Требование одно: команду могут выполнить дважды, и второй раз не должен навредить.
```

## Что запомнить

- Команда хранит всё, что нужно для выполнения и отмены.
- Отменяют в обратном порядке, прежнее значение запоминают заранее.
- Без отмены и очереди хватает `Action`.
