# Command

Ты научишься превращать действие в объект, чтобы его запоминать и отменять.

## Архив Горизонта

Оператор двигал манипулятор, а кнопки «отменить» не было: действия никто не записывал.

## Действие как объект

```csharp run
using System.Collections.Generic;

var arm = new Arm();
var history = new Stack<ICommand>();

Run(new Move(arm, 3));
Run(new Move(arm, 5));
Console.WriteLine(arm.Position);
history.Pop().Undo();
Console.WriteLine(arm.Position);

void Run(ICommand command)
{
    command.Execute();
    history.Push(command);
}

interface ICommand
{
    void Execute();
    void Undo();
}

class Arm
{
    public int Position;
}

class Move(Arm arm, int step) : ICommand
{
    public void Execute() => arm.Position += step;
    public void Undo() => arm.Position -= step;
}
```

```text output
8
3
```

Команда знает, что сделать и как это отменить. История — это стек.

```quiz dp-q-221
Что нужно команде для отмены?
- [x] Достаточно сведений, чтобы вернуть прежнее состояние
- [ ] Только имя
- [ ] Ссылка на компилятор
> Иногда запоминают старое значение.
```

```text
Пульт → ICommand → Arm
Stack<ICommand> — история для отмены
```

## Отмена, когда прибавить и вычесть мало

Если действие нельзя обратить вычислением, команда запоминает прежнее состояние.

```csharp run
var light = new Light { Level = 40 };
var command = new SetLevel(light, 90);
command.Execute();
Console.WriteLine(light.Level);
command.Undo();
Console.WriteLine(light.Level);

class Light
{
    public int Level;
}

class SetLevel(Light light, int level)
{
    private int previous;

    public void Execute()
    {
        previous = light.Level;
        light.Level = level;
    }

    public void Undo() => light.Level = previous;
}
```

```text output
90
40
```

## Компромисс

Обычный делегат проще, если отмена и очередь не нужны. Не всё можно отменить: отправленное письмо не вернуть.

```quiz dp-q-222
Когда хватит делегата Action?
- [x] Когда нужен только вызов без отмены
- [ ] Когда нужна история
- [ ] Когда команды сериализуют
> Объект нужен ради памяти о действии.
```

## Что запомнить

- Действие становится объектом.
- История — стек команд.
- Отмена требует прежнего состояния.
