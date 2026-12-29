# Двойники: время под контролем

Ты научишься подменять часы и порядок внешних ответов.

## Архив Горизонта

Проверка просроченной заявки проходила только до конца месяца.

## Часы как зависимость

```csharp run
var clock = new FixedClock(100);
var checker = new Deadline(clock, due: 90);
Console.WriteLine(checker.IsLate());

interface IClock
{
    int Now { get; }
}

class FixedClock(int now) : IClock
{
    public int Now => now;
}

class Deadline(IClock clock, int due)
{
    public bool IsLate() => clock.Now > due;
}
```

```text output
True
```

Код получает часы снаружи, и тест ставит любое «сейчас». В .NET для этого есть `TimeProvider`.

```quiz csa-q-441
Почему не стоит читать DateTime.Now прямо в логике?
- [x] Тест не сможет задать нужный момент
- [ ] Это медленнее всего
- [ ] Значение всегда равно нулю
> Результат зависит от дня запуска.
```

## Подсчёт обращений

```csharp run
var sender = new Spy();
Notify(sender, "тревога");
Console.WriteLine($"{sender.Count} {sender.Last}");

static void Notify(ISender target, string text) => target.Send(text);

interface ISender
{
    void Send(string text);
}

class Spy : ISender
{
    public int Count;
    public string Last = "";
    public void Send(string text)
    {
        Count++;
        Last = text;
    }
}
```

```text output
1 тревога
```

Двойник-шпион запоминает, что с ним делали, и тест проверяет это без настоящей отправки.

```quiz csa-q-442
Что проверяет тест со шпионом?
- [x] Какие вызовы сделал код
- [ ] Что сообщение доставлено по сети
- [ ] Скорость сервера
> Сеть в тесте не участвует.
```

## Ограничения

Слишком много двойников проверяют устройство кода, а не поведение. Двойник может расходиться с настоящей системой, поэтому нужны и интеграционные тесты.

## Что запомнить

- Время передают зависимостью.
- Шпион проверяет вызовы.
- Двойники не заменяют настоящую проверку.
