# Proxy: заместитель объекта

Клиент думает, что работает с документом. На самом деле перед ним заместитель, который решает, стоит ли документ будить.

## Архив Горизонта

Архив в полгигабайта загружали при каждом запуске. Открывали его раз в неделю.

## Загрузить, когда понадобится

```csharp run
IDocument archive = new LazyDocument("архив");
Console.WriteLine("станция запущена");
Console.WriteLine(archive.Read());
Console.WriteLine(archive.Read());

interface IDocument
{
    string Read();
}

class Document : IDocument
{
    private readonly string text;
    public Document(string name)
    {
        Console.WriteLine($"загружаю {name}…");
        text = $"текст: {name}";
    }
    public string Read() => text;
}

class LazyDocument(string name) : IDocument
{
    private Document? real;
    public string Read()
    {
        real ??= new Document(name);
        return real.Read();
    }
}
```

```text output
станция запущена
загружаю архив…
текст: архив
текст: архив
```

`??=` присваивает значение, только если слева `null`. Загрузка случилась после запуска и один раз.

Proxy реализует тот же интерфейс, что и настоящий объект, и управляет доступом к нему.

```diagram
Код станции <actor> | читает документ | Client
IDocument <interface> | договор | Subject
  Read()

LazyDocument | заместитель | Proxy
  real = null
Document | читает файл долго | Real Subject
---
Код станции -> IDocument: Read()
LazyDocument => IDocument
Document => IDocument
LazyDocument ..> Document: при первом чтении
---
1. LazyDocument: Станция запущена, а документ ещё не загружен: на его месте заместитель.
2. Код станции > IDocument: Код читает документ как обычно.
3. LazyDocument > Document: Только теперь заместитель создаёт настоящий документ и ждёт загрузки.
4. IDocument > LazyDocument: Второе чтение обойдётся без загрузки: документ уже есть.
> Договор тот же, а дорогая работа отложена до первого чтения.
```

```quiz dp-q-203
Документ ни разу не прочитали. Сколько раз он загрузится?
- [x] Ни разу
- [ ] Один раз, при создании заместителя
- [ ] Один раз, в конце программы
> Конструктор `Document` вызывается внутри `Read`. В этом и есть выгода отложенной загрузки.
```

## Какие бывают заместители

```pairs
Соедини вид заместителя и его работу.
ленивый = создаёт дорогой объект при первом обращении
защитный = проверяет права до вызова
удалённый = выглядит как обычный объект, а ходит по сети
кеширующий = возвращает сохранённый ответ
> Удалённый заместитель опасен тем, что сетевой вызов выглядит как обычный. Поэтому такие методы делают асинхронными.
```

```csharp run
foreach (string role in new[] { "смотритель", "гость" })
{
    IDocument log = new GuardedDocument(new Journal(), role);
    try
    {
        Console.WriteLine($"{role}: {log.Read()}");
    }
    catch (UnauthorizedAccessException)
    {
        Console.WriteLine($"{role}: доступ закрыт");
    }
}

interface IDocument { string Read(); }
class Journal : IDocument { public string Read() => "записи смены"; }

class GuardedDocument(IDocument inner, string role) : IDocument
{
    public string Read() =>
        role == "смотритель" ? inner.Read() : throw new UnauthorizedAccessException();
}
```

```text output
смотритель: записи смены
гость: доступ закрыт
```

## Proxy или Decorator

Код похож: тот же интерфейс, объект внутри. Decorator добавляет новое поведение и получает готовый объект снаружи. Proxy решает, когда, кому и пускать ли вообще к объекту, и часто создаёт его сам.

```quiz dp-q-204
Чем опасен ленивый заместитель в игре?
- [x] Долгая загрузка случится в неожиданный момент, посреди кадра
- [ ] Объект загрузится дважды
- [ ] Интерфейс объекта изменится
> Лень переносит цену, а не отменяет её. Иногда лучше загрузить заранее, на экране ожидания.
```

Если нужна только отложенная загрузка одного значения, отдельный класс не обязателен: есть готовый `Lazy<T>`.

## Что запомнить

- Заместитель выглядит как настоящий объект и управляет доступом к нему.
- Ленивый заместитель переносит цену на первое обращение.
- Для одного значения хватает `Lazy<T>`.
