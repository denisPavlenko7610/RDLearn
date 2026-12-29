# Observer

Ты научишься уведомлять подписчиков об изменениях и отписывать их.

## Архив Горизонта

Табло счёта опрашивало игру каждую секунду, а закрытые окна продолжали получать обновления.

## События в C#

`event` — встроенный способ: издатель не знает, кто слушает.

```csharp run
var score = new Score();
void Show(int value) => Console.WriteLine($"счёт {value}");

score.Changed += Show;
score.Add(5);
score.Changed -= Show;
score.Add(5);
Console.WriteLine(score.Total);

class Score
{
    public event Action<int>? Changed;
    public int Total { get; private set; }

    public void Add(int points)
    {
        Total += points;
        Changed?.Invoke(Total);
    }
}
```

```text output
счёт 5
10
```

После отписки вывода нет, хотя счёт растёт.

```quiz dp-q-271
Что знает издатель о подписчиках?
- [x] Ничего, кроме сигнатуры обработчика
- [ ] Их классы
- [ ] Их количество заранее
> Поэтому связь слабая.
```

## Отписка через IDisposable

Подписку удобно вернуть объектом, который её снимает.

```csharp run
var score = new Score();
using (score.Subscribe(value => Console.WriteLine($"в окне: {value}")))
    score.Add(3);
score.Add(3);
Console.WriteLine(score.Total);

class Score
{
    private Action<int>? changed;
    public int Total { get; private set; }

    public IDisposable Subscribe(Action<int> handler)
    {
        changed += handler;
        return new Unsubscriber(() => changed -= handler);
    }

    public void Add(int points)
    {
        Total += points;
        changed?.Invoke(Total);
    }
}

sealed class Unsubscriber(Action stop) : IDisposable
{
    public void Dispose() => stop();
}
```

```text output
в окне: 3
6
```

```text
Score --событие--> Show
```

## Компромисс

Забытая отписка держит подписчика в памяти, пока жив издатель. Порядок вызова обработчиков не стоит считать частью договора.

```quiz dp-q-272
Почему нужно отписываться от долгоживущего издателя?
- [x] Иначе подписчик не освобождается из памяти
- [ ] Иначе не компилируется
- [ ] Иначе событие сработает дважды всегда
> Издатель хранит ссылку на обработчик.
```

## Что запомнить

- `event` разделяет издателя и слушателя.
- Подписку нужно снимать.
- `IDisposable` делает это удобным.
