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

```compare csharp
var source = new Sensor();
int count = 0;
source.Ready += () => count++;
source.Emit();
class Sensor
{
    public event Action? Ready;
    public void Emit() => Ready?.Invoke();
}
=== python
handlers = []
handlers.append(lambda: 1)
count = sum(handler() for handler in handlers)
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== javascript
const source = new EventTarget();
let count = 0;
source.addEventListener("ready", () => count++);
source.dispatchEvent(new Event("ready"));
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== typescript
const source = new EventTarget();
let count = 0;
source.addEventListener("ready", () => count++);
source.dispatchEvent(new Event("ready"));
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== java
var handlers = new java.util.ArrayList<Runnable>();
int[] count = {0};
handlers.add(() -> count[0]++);
handlers.forEach(Runnable::run);
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== cpp
std::vector<std::function<void()>> handlers;
int count = 0;
handlers.push_back([&count] { ++count; });
for (auto& handler : handlers) handler();
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== c
void on_ready(int *count) { ++*count; }
void (*handler)(int *) = on_ready;
int count = 0;
handler(&count);
> C здесь хранит указатель и явно передаёт состояние. Событие C# управляет списком подписчиков через `+=` и `-=`.
=== php
$handlers = [];
$count = 0;
$handlers[] = function () use (&$count) { $count++; };
foreach ($handlers as $handler) $handler();
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== go
count := 0
handlers := []func(){func() { count++ }}
for _, handler := range handlers { handler() }
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== kotlin
var count = 0
val handlers = mutableListOf<() -> Unit>()
handlers.add { count++ }
handlers.forEach { it() }
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== swift
var count = 0
var handlers: [() -> Void] = []
handlers.append { count += 1 }
handlers.forEach { $0() }
> В C# подписка записывается через `+=`. Вызвать событие напрямую может объявивший его тип, а обработчики выполняются при публикации.
=== rust
let count = std::cell::Cell::new(0);
let handlers = [|
>  count.set(count.get() + 1)];~for handler in handlers { handler(); }~let count = count.get();
```

```work
Событие рассказывает, а не просит
Имя события пишут в прошедшем времени: `OrderPaid`, `DoorOpened`. Если тянет назвать его `SendEmail`, это уже команда, и у неё должен быть один исполнитель. И у события не ждут ответа: кто подписан, издатель не знает.
```

## Что запомнить

- Событие вызывает только сам объект, остальные подписываются.
- Вызывай через `?.Invoke`.
- Сначала измени состояние, потом сообщи.
