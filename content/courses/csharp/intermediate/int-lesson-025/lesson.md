# Отписка от событий и утечки памяти

**Подписка** — это ссылка на подписчика. Пока жив источник события, жив и тот, кого он зовёт, даже если он давно никому не нужен.

## Архив Горизонта

Рен открыл панель робота, закрыл, открыл снова. Теперь на каждое событие приходит по два сообщения, а к утру будет двадцать.

## Лишний голос

```csharp run
var bus = new Bus();
for (int i = 1; i <= 2; i++)
{
    var panel = new Panel(i);
    bus.Sent += panel.Show;
}
bus.Send("hello");

class Bus
{
    public event Action<string> Sent;
    public void Send(string text) => Sent?.Invoke(text);
}

class Panel
{
    private readonly int id;
    public Panel(int id) => this.id = id;
    public void Show(string text) => Console.WriteLine($"panel {id}: {text}");
}
```

```text output
panel 1: hello
panel 2: hello
```

Переменная `panel` исчезла после цикла, а обе панели отвечают: `bus` хранит ссылки на них. В долгой программе такие объекты копятся и занимают память.

## Отписаться можно от того же самого

```csharp run
var bus = new Bus();
bus.Sent += text => Console.WriteLine($"lambda {text}");
bus.Sent -= text => Console.WriteLine($"lambda {text}");

Action<string> handler = text => Console.WriteLine($"handler {text}");
bus.Sent += handler;
bus.Sent -= handler;

bus.Send("test");

class Bus
{
    public event Action<string> Sent;
    public void Send(string text) => Sent?.Invoke(text);
}
```

```text output
lambda test
```

Две одинаковые на вид лямбды — разные объекты, поэтому первая отписка ничего не убрала. Обработчик сохраняют в переменную или пишут обычным методом.

```quiz csi-q-049
`bus.Sent -= handler` для обработчика, которого там нет. Что будет?
- [ ] Исключение
- [x] Ничего
- [ ] Удалится последний подписчик
> Лишняя отписка безопасна. Поэтому ошибка с лямбдой и остаётся незамеченной.
```

## Подписка, которая закрывает себя

Удобно, когда подписка возвращает объект, умеющий её отменить. Для этого есть `IDisposable`; подробно он разобран в модуле о ресурсах.

```csharp run
var bus = new Bus();
IDisposable subscription = bus.Listen(text => Console.WriteLine(text));

bus.Send("one");
subscription.Dispose();
bus.Send("two");

class Bus
{
    private event Action<string> Sent;
    public void Send(string text) => Sent?.Invoke(text);

    public IDisposable Listen(Action<string> handler)
    {
        Sent += handler;
        return new Subscription(() => Sent -= handler);
    }
}

class Subscription : IDisposable
{
    private readonly Action cancel;
    public Subscription(Action cancel) => this.cancel = cancel;
    public void Dispose() => cancel();
}
```

```text output
one
```

```predict csi-q-050
Что выведет программа?
---
Action work = () => { };
Action hello = () => Console.WriteLine("hi");
work += hello;
work += hello;
work -= hello;
work();
= hi
> Подписок было две, отписка сняла одну.
```

```compare csharp
var source = new Sensor();
int count = 0;
Action handler = () => count++;
source.Ready += handler;
source.Emit();
source.Ready -= handler;
source.Emit();
class Sensor
{
    public event Action? Ready;
    public void Emit() => Ready?.Invoke();
}
=== python
def handler(): return 1
handlers = [handler]
count = sum(h() for h in handlers)
handlers.remove(handler)
count += sum(h() for h in handlers)
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== javascript
const source = new EventTarget();
let count = 0;
const handler = () => count++;
source.addEventListener("ready", handler);
source.dispatchEvent(new Event("ready"));
source.removeEventListener("ready", handler);
source.dispatchEvent(new Event("ready"));
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== typescript
const source = new EventTarget();
let count = 0;
const handler: EventListener = () => { count++; };
source.addEventListener("ready", handler);
source.dispatchEvent(new Event("ready"));
source.removeEventListener("ready", handler);
source.dispatchEvent(new Event("ready"));
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== java
var handlers = new java.util.ArrayList<Runnable>();
int[] count = {0};
Runnable handler = () -> count[0]++;
handlers.add(handler);
handlers.forEach(Runnable::run);
handlers.remove(handler);
handlers.forEach(Runnable::run);
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== cpp
int count = 0;
std::function<void()> handler = [&count] { ++count; };
if (handler) handler();
handler = nullptr;
if (handler) handler();
> В C++ здесь очищается единственный слот. C# удаляет из события конкретный делегат.
=== c
void on_ready(int *count) { ++*count; }
void (*handler)(int *) = on_ready;
int count = 0;
if (handler) handler(&count);
handler = NULL;
if (handler) handler(&count);
> В C здесь очищается единственный указатель. В C# событие может хранить несколько обработчиков.
=== php
$count = 0;
$handler = function () use (&$count) { $count++; };
$handlers = ["counter" => $handler];
foreach ($handlers as $callback) $callback();
unset($handlers["counter"]);
foreach ($handlers as $callback) $callback();
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== go
count := 0
handlers := map[string]func(){"counter": func() { count++ }}
for _, handler := range handlers { handler() }
delete(handlers, "counter")
for _, handler := range handlers { handler() }
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== kotlin
var count = 0
val handler: () -> Unit = { count++ }
val handlers = mutableListOf(handler)
handlers.forEach { it() }
handlers.remove(handler)
handlers.forEach { it() }
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== swift
var count = 0
var handlers: [String: () -> Void] = ["counter": { count += 1 }]
handlers.values.forEach { $0() }
handlers.removeValue(forKey: "counter")
handlers.values.forEach { $0() }
> Для отписки от события C# сохранён делегат, использованный при подписке. После `-=` второй сигнал не увеличивает счётчик.
=== rust
let count = std::cell::Cell::new(0);
let mut handler = Some(|
>  count.set(count.get() + 1));~if let Some(f) = handler.as_ref() { f(); }~handler = None;~if let Some(f) = handler.as_ref() { f(); }~let count = count.get();
```

```work
Игра, которая тяжелеет
После двадцати боёв игра тормозит, а врагов на экране столько же. Каждый бой подписывал счётчик на событие, и никто не отписывал. Проверяют просто: открыть и закрыть экран десять раз и посмотреть, сколько раз сработал один щелчок.
```

## Что запомнить

- Источник события держит подписчика в памяти.
- Отписывают тот же самый обработчик, а не похожую лямбду.
- Вместе с подпиской реши, кто и когда её снимет.
