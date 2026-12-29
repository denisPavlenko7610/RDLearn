# Channels: очередь производителя и потребителя

Один пишет быстро, другой читает медленно. Между ними нужна труба, которая не лопнет.

## Архив Горизонта

Датчики писали быстрее, чем обработчик читал, и очередь съедала память.

## Записать и завершить

```csharp run
using System.Threading.Channels;
using System.Threading.Tasks;

var channel = Channel.CreateUnbounded<int>();
for (int i = 1; i <= 3; i++)
    channel.Writer.TryWrite(i);
channel.Writer.Complete();

await foreach (var value in channel.Reader.ReadAllAsync())
    Console.WriteLine(value);
Console.WriteLine("конец");
```

```text output
1
2
3
конец
```

`Complete` сообщает, что новых элементов не будет. Без него цикл чтения ждал бы вечно.

```quiz csa-q-361
Зачем вызывать Writer.Complete()?
- [x] Чтобы читатель узнал о конце потока
- [ ] Чтобы очистить очередь
- [ ] Чтобы ускорить запись
> Иначе читатель ждёт следующий элемент.
```

## Ограниченная очередь

```csharp run
using System.Threading.Channels;

var channel = Channel.CreateBounded<int>(2);
Console.WriteLine(channel.Writer.TryWrite(1));
Console.WriteLine(channel.Writer.TryWrite(2));
Console.WriteLine(channel.Writer.TryWrite(3));
```

```text output
True
True
False
```

Ограниченный канал защищает память. `TryWrite` возвращает false, а `WriteAsync` подождёт свободное место. Что делать с переполнением, задаёт `BoundedChannelFullMode`: ждать или отбрасывать.

```quiz csa-q-362
Что происходит с ограниченным каналом, когда он полон и вызван TryWrite?
- [x] Возвращает false
- [ ] Увеличивает размер
- [ ] Бросает исключение
> Решать, что делать, будет код.
```

## Отмена и ошибки

Чтение принимает токен отмены. Производитель может передать ошибку в `Complete(error)`, и она придёт читателю.

```pairs csa-q-363
Соедини режим переполнения и подходящие данные.
Wait = команды, которые нельзя терять
DropOldest = показания, важно только самое свежее
DropWrite = накопленное важнее нового
> С `Wait` писатель через `WriteAsync` сам притормозит, когда читатель отстаёт. Это называют обратным давлением.
```

## Ограничения

Канал работает внутри одного процесса. Данные после перезапуска теряются: для надёжной доставки нужны внешние очереди.

## Что запомнить

- `Complete` завершает поток.
- Ограничение защищает память.
- Переполнение — решение, а не случайность.
