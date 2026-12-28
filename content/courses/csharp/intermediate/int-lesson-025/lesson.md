# Отписка от событий и утечки памяти

Подписка — это ссылка на подписчика. Пока жив источник события, жив и тот, кого он зовёт, даже если он давно никому не нужен.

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

## Что запомнить

- Источник события держит подписчика в памяти.
- Отписывают тот же самый обработчик, а не похожую лямбду.
- Вместе с подпиской реши, кто и когда её снимет.
