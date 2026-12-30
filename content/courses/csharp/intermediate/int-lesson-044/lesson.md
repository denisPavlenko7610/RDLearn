# Тестовые двойники

Код, который спрашивает время или сеть, трудно проверить: ответ каждый раз другой. На время теста настоящую зависимость заменяют предсказуемой.

## Архив Горизонта

Ночной режим включается в 22:00. Чтобы проверить его, Мира каждый вечер ждёт до десяти. Если что-то не так, следующая попытка завтра.

## Время, которым мы управляем

```csharp run
var clock = new FakeClock { Hour = 21 };
var lights = new Lights(clock);
Console.WriteLine(lights.Mode);

clock.Hour = 22;
Console.WriteLine(lights.Mode);

interface IClock { int Hour { get; } }

class SystemClock : IClock
{
    public int Hour => DateTime.Now.Hour;
}

class FakeClock : IClock
{
    public int Hour { get; set; }
}

class Lights
{
    private readonly IClock clock;
    public Lights(IClock clock) => this.clock = clock;
    public string Mode => clock.Hour is >= 22 or < 6 ? "night" : "day";
}
```

```text output
day
night
```

`Lights` не знает, какие часы ему дали. В программе это `SystemClock`, в тесте — `FakeClock`. Если бы класс сам вызывал `DateTime.Now`, подменить время было бы нельзя.

## Кто был вызван

Иногда проверить нужно не ответ, а действие: отправлено ли сообщение. Двойник его запоминает.

```csharp run
using System.Collections.Generic;

var messages = new FakeMessages();
var alarm = new Alarm(messages);

alarm.Check(50);
alarm.Check(95);

Console.WriteLine(messages.Sent.Count);
Console.WriteLine(messages.Sent[0]);

interface IMessages { void Send(string text); }

class FakeMessages : IMessages
{
    public List<string> Sent { get; } = new List<string>();
    public void Send(string text) => Sent.Add(text);
}

class Alarm
{
    private readonly IMessages messages;
    public Alarm(IMessages messages) => this.messages = messages;
    public void Check(int degrees)
    {
        if (degrees > 80) messages.Send($"hot: {degrees}");
    }
}
```

```text output
1
hot: 95
```

```quiz csi-q-087
Что стоит заменять двойником?
- [ ] Каждый класс, с которым работает код
- [x] То, что медленно, непредсказуемо или имеет последствия: сеть, время, почта
- [ ] Только собственные классы
> Если заменить всё, тест проверит двойников, а не программу.
```

```pairs
Соедини двойника и его задачу.
Заглушка = Возвращает заранее заданный ответ
Шпион = Запоминает, как его вызывали
Упрощённая замена = Работает по-настоящему, но в памяти
> Названия в разных командах путают. Важнее понимать, что именно проверяет тест.
```

```predict csi-q-088
Что выведет программа?
---
var random = new Random(5);
var same = new Random(5);
Console.WriteLine(random.Next(100) == same.Next(100));
= True
> Одинаковое начальное число даёт одинаковую последовательность. Это тоже способ сделать тест предсказуемым.
```

```work
Подделок должно быть мало
Если в тесте восемь подделок, он проверяет подделки. Их ставят на границе: время, почта, чужой сервис. Свои классы берут настоящими. А базу часто поднимают по-настоящему в контейнере, это несколько секунд.
```

## Что запомнить

- Зависимость получают снаружи через интерфейс.
- Двойник задаёт ответ или запоминает вызовы.
- Заменяй внешнее и непредсказуемое, а не всё подряд.
