# Observer: подписка на события

Счёт изменился. Кому это интересно, счёту знать незачем: заинтересованные подпишутся сами.

## Архив Горизонта

Закрытое окно продолжало получать обновления счёта. Память росла, пока станция не перезагрузилась.

## Событие в C#

```csharp run
var score = new Score();
score.Changed += value => Console.WriteLine($"на экране {value}");
score.Changed += value => { if (value >= 100) Console.WriteLine("достижение!"); };
score.Add(60);
score.Add(50);

class Score
{
    private int total;
    public event Action<int>? Changed;

    public void Add(int points)
    {
        total += points;
        Changed?.Invoke(total);
    }
}
```

```text output
на экране 60
на экране 110
достижение!
```

Observer: источник хранит список подписчиков и сообщает им об изменении. В C# этот список встроен в `event`. Снаружи с событием можно только подписаться (`+=`) и отписаться (`-=`): вызвать его или стереть чужие подписки нельзя.

```diagram
Score | счёт игры | Subject
  Add(points)
  event Changed

Экран | показывает счёт | Observer
Достижения | ждут 100 очков | Observer
---
Score ..> Экран: Changed(110)
Score ..> Достижения: Changed(110)
---
1. Score: Добавили очки, теперь их 110. Счёт сообщает: «я изменился».
2. Score > Экран: Экран подписан и обновляет число.
3. Score > Достижения: Достижения тоже подписаны: 110 не меньше 100, награда!
> `Score` не знает, кто подписан. Новый подписчик не потребует правок в нём.
```

`?.Invoke` нужен потому, что событие без подписчиков равно `null`.

```quiz dp-q-273
Чем `event Action<int>` лучше открытого поля `Action<int>`?
- [x] Посторонний не сможет вызвать событие или заменить всех подписчиков через `=`
- [ ] Событие вызывает обработчики одновременно в разных потоках
- [ ] Событие само отписывает закрытые окна
> Обработчики вызываются по очереди, в том же потоке и в порядке подписки. А отписка — забота подписчика.
```

## Отписка

```bug
После закрытия окно всё равно получает обновления. Какая строка не работает?
---
class Window(Score score)
{
    public void Open() => score.Changed += v => Show(v);
    public void Close() => score.Changed -= v => Show(v); <-
    private void Show(int v) => Console.WriteLine(v);
}
> Во второй строке создаётся новая лямбда, а не та, которую подписали. Отписывают тот же метод: `+= Show` и `-= Show`.
```

Событие хранит ссылку на подписчика. Пока жив источник, живо и закрытое окно со всеми данными: сборщик мусора не вправе его убрать. Это самая частая утечка памяти в приложениях на C#, и в Unity тоже: подписку в `OnEnable` снимают в `OnDisable`.

Удобный приём — вернуть подписчику объект, который умеет отписывать:

```csharp run
var score = new Score();
using (score.Subscribe(v => Console.WriteLine($"окно видит {v}")))
{
    score.Set(10);
}
score.Set(20);
Console.WriteLine("окно закрыто");

class Score
{
    private event Action<int>? Changed;
    public void Set(int value) => Changed?.Invoke(value);

    public IDisposable Subscribe(Action<int> handler)
    {
        Changed += handler;
        return new Subscription(() => Changed -= handler);
    }

    private class Subscription(Action cancel) : IDisposable
    {
        public void Dispose() => cancel();
    }
}
```

```text output
окно видит 10
окно закрыто
```

`using` вызовет `Dispose` при выходе из блока, даже если внутри случится ошибка.

## Когда обработчик падает

```predict dp-q-274
Первый подписчик бросает исключение. Что напечатает программа?
---
Action? changed = null;
changed += () => throw new InvalidOperationException("сбой");
changed += () => Console.WriteLine("второй подписчик");
try
{
    changed();
}
catch (InvalidOperationException)
{
    Console.WriteLine("ошибка у источника");
}
= ошибка у источника
> Исключение прервало рассылку и вернулось к тому, кто вызвал событие. Второй подписчик ничего не узнал. Если это недопустимо, источник вызывает обработчики по одному, каждый в своём `try`.
```

Событиями легко увлечься: когда одно вызывает другое, а то третье, путь программы не проследить. Если вызывающий обязан дождаться результата или порядок важен, лучше обычный вызов метода.

```compare unity
door.Opened += OnDoorOpened;
=== unreal
Door->OnOpened.AddDynamic(this, &AGuard::HandleOpened);
> Метод должен быть помечен `UFUNCTION()`, иначе подписка не сработает.
=== godot
door.opened.connect(_on_door_opened)
> Когда узел удалят, сигнал отпишется сам.
=== roblox
local link = door.Opened:Connect(onDoorOpened)
> Чтобы отписаться, хранят соединение и вызывают `link:Disconnect()`.
```

```work
Утечка, которую не видно
Окно закрыли, а оно всё ещё получает события и держит в памяти полэкрана. Это самая частая утечка в C#. Подписку и отписку пишут парой в один присест: `OnEnable` и `OnDisable` в Unity, конструктор и `Dispose` в обычном коде. Нашли `+=` без `-=`, спроси на ревью.
```

## Что запомнить

- Источник не знает подписчиков, подписчики знают источник.
- Отписывают тот же метод, который подписали.
- Забытая подписка держит объект в памяти.
