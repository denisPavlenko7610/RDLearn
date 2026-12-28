# События: event и подписка

Один объект заметил важное, а отреагировать должны многие. Событие позволяет сообщить об этом, не зная получателей.

## Архив Горизонта

При перегреве датчик должен включить вентилятор, записать строку в журнал и вызвать дежурного. Сейчас он сам вызывает все три системы, и без вентилятора его уже не запустить.

## Датчик и подписчики

```csharp run
var sensor = new Sensor();
sensor.Overheated += (sender, degrees) => Console.WriteLine($"fan on: {degrees}");
sensor.Overheated += (sender, degrees) => Console.WriteLine($"journal: {degrees}");

sensor.Report(60);
sensor.Report(95);

class Sensor
{
    public event EventHandler<int> Overheated;

    public void Report(int degrees)
    {
        if (degrees > 80) Overheated?.Invoke(this, degrees);
    }
}
```

```text output
fan on: 95
journal: 95
```

`event` объявляет событие, `+=` подписывает на него. `?.` нужен потому, что без подписчиков событие равно `null`. Первый аргумент — кто сообщил, второй — подробности.

```quiz csi-q-047
Чем `event EventHandler<int> Overheated` отличается от обычного открытого поля того же типа?
- [ ] Событие работает быстрее
- [x] Снаружи на него можно только подписаться или отписаться, но не вызвать и не стереть
- [ ] На поле нельзя подписать два обработчика
> Поле позволило бы любому написать `sensor.Overheated = null` и отключить всех остальных.
```

## Подробности в своём типе

Когда одного числа мало, данные собирают в запись.

```csharp run
var gate = new Gate("North");
gate.Changed += (sender, change) => Console.WriteLine($"{change.Name}: {change.Before} -> {change.After}");

gate.Move(40);
gate.Move(40);
gate.Move(100);

record GateChange(string Name, int Before, int After);

class Gate
{
    private readonly string name;
    private int position;

    public Gate(string name) => this.name = name;

    public event EventHandler<GateChange> Changed;

    public void Move(int next)
    {
        if (next == position) return;
        var change = new GateChange(name, position, next);
        position = next;
        Changed?.Invoke(this, change);
    }
}
```

```text output
North: 0 -> 40
North: 40 -> 100
```

Сначала объект меняет себя, потом сообщает. Иначе обработчик спросит состояние и увидит старое.

```predict csi-q-048
Что выведет программа?
---
var bell = new Bell();
bell.Ring();
bell.Rang += () => Console.WriteLine("A");
bell.Rang += () => Console.WriteLine("B");
bell.Ring();
class Bell
{
    public event Action Rang;
    public void Ring() => Rang?.Invoke();
}
= A
= B
> Первый звонок никто не слышал: подписок ещё не было. Обработчики идут в порядке подписки.
```

## Что запомнить

- Событие вызывает только сам объект, остальные подписываются.
- Вызывай через `?.Invoke`.
- Сначала измени состояние, потом сообщи.
