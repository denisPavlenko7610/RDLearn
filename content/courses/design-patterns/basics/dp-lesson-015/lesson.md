# Bridge: две независимые оси

Если у классов в имени два прилагательных, а то и три, скорее всего, в одном дереве смешали разные вещи.

## Архив Горизонта

Тревога по радио, тревога на табло, отчёт по радио, отчёт на табло. Для нового канала связи понадобилось ещё столько классов, сколько есть видов сообщений.

## Перемножение

```csharp run
int kinds = 4, channels = 3;
Console.WriteLine($"одно дерево: {kinds * channels} классов");
Console.WriteLine($"две оси: {kinds + channels} классов");
```

```text output
одно дерево: 12 классов
две оси: 7 классов
```

Вид сообщения и канал меняются независимо: тревога остаётся тревогой и по радио, и на табло. Когда оба признака зашиты в один класс (`RadioAlarm`, `BoardAlarm`), классы приходится создавать для каждой пары.

## Мост между осями

Bridge разделяет их: одна ось становится полем другой.

```csharp run
IChannel[] channels = { new Radio(), new Board() };
foreach (var channel in channels)
{
    new Alarm(channel).Send("дым в отсеке 3");
    new Report(channel).Send("смена окончена");
}

interface IChannel
{
    void Deliver(string line);
}

class Radio : IChannel { public void Deliver(string line) => Console.WriteLine($"[радио] {line}"); }
class Board : IChannel { public void Deliver(string line) => Console.WriteLine($"[табло] {line}"); }

abstract class Message(IChannel channel)
{
    protected IChannel Channel => channel;
    public abstract void Send(string text);
}

class Alarm(IChannel channel) : Message(channel)
{
    public override void Send(string text) => Channel.Deliver($"ТРЕВОГА: {text.ToUpper()}");
}

class Report(IChannel channel) : Message(channel)
{
    public override void Send(string text) => Channel.Deliver($"отчёт: {text}");
}
```

```text output
[радио] ТРЕВОГА: ДЫМ В ОТСЕКЕ 3
[радио] отчёт: смена окончена
[табло] ТРЕВОГА: ДЫМ В ОТСЕКЕ 3
[табло] отчёт: смена окончена
```

```diagram
Message <abstract> | что сказать | Abstraction
  Send(text)
IChannel <interface> | как доставить | Implementor
  Deliver(line)

Alarm | «ТРЕВОГА: …»
Report | «отчёт: …»
Radio | [радио]
Board | [табло]
---
Message -> IChannel: мост
Alarm => Message
Report => Message
Radio => IChannel
Board => IChannel
---
1. Alarm > Message: Тревога решает, что сказать: крупно и с пометкой.
2. Message > IChannel: Готовая строка переходит по мосту на другую сторону.
3. IChannel > Radio: Радио решает, как её доставить. О тревогах оно не знает.
4. IChannel > Board: Тот же текст уйдёт на табло, если передать другой канал.
> Слева растут виды сообщений, справа каналы. Между собой стороны не перемножаются.
```

Левую сторону в каталоге паттернов называют **абстракцией**: это то, что видит клиент. Правую — реализацией. Новый канал — один класс, и все виды сообщений сразу умеют им пользоваться.

```quiz dp-q-153
Добавили канал «Динамик». Сколько классов сообщений придётся изменить?
- [x] Ни одного
- [ ] По одному на каждый вид
- [ ] Только базовый `Message`
> Сообщения знают лишь `IChannel`. В этом и смысл моста.
```

## Похож на Strategy и Adapter

Код почти одинаков: объект хранит интерфейс и вызывает его. Отличается намерение.

```pairs
Соедини паттерн и вопрос, на который он отвечает.
Bridge = как не перемножать две оси изменений
Strategy = как заменить один алгоритм другим
Adapter = как использовать готовый класс с чужим интерфейсом
> Bridge закладывают при проектировании, а адаптер появляется, когда несовместимые части уже существуют.
```

```quiz dp-q-154
Есть три вида сообщений и один канал, другого не планируют. Нужен ли мост?
- [x] Нет: вторая ось не меняется, это лишний слой
- [ ] Да: так правильно с точки зрения паттернов
- [ ] Да: без него нельзя добавить четвёртый вид
> Мост окупается, когда растут обе оси. Одну ось закрывает обычный интерфейс.
```

## Что запомнить

- Два независимых признака — две иерархии, связанные полем.
- Классы складываются, а не перемножаются.
- Пока одна ось неподвижна, мост не нужен.
