# Stream: копирование потока

Поток байтов помнит место, на котором остановился. Забудешь о нём ты — скопируешь пустоту.

## Архив Горизонта

Копия отчёта получалась пустой, хотя исходный поток был полон.

## Позиция

```csharp run
using System.IO;

var source = new MemoryStream();
source.Write(new byte[] { 1, 2, 3 });
var copy = new MemoryStream();
source.CopyTo(copy);
Console.WriteLine(copy.Length);

source.Position = 0;
source.CopyTo(copy);
Console.WriteLine(copy.Length);
```

```text output
0
3
```

После записи позиция стоит в конце, и копировать нечего. `CopyTo` начинает с текущей позиции.

```quiz csa-q-391
Почему копия пустая сразу после записи в поток?
- [x] Позиция в конце потока
- [ ] CopyTo ничего не копирует в память
- [ ] Поток закрыт
> Верни `Position` в начало.
```

## Read может вернуть меньше

```csharp run
using System.IO;

var source = new MemoryStream(new byte[] { 1, 2, 3, 4, 5 });
var buffer = new byte[2];
int total = 0, read;
while ((read = source.Read(buffer, 0, buffer.Length)) > 0)
    total += read;
Console.WriteLine(total);
```

```text output
5
```

`Read` возвращает, сколько байтов получено, и это может быть меньше размера буфера. Читают в цикле, пока не придёт ноль.

```quiz csa-q-392
Когда поток закончился?
- [x] Когда Read вернул 0
- [ ] Когда Read вернул меньше размера буфера
- [ ] Когда буфер заполнен
> Неполный ответ — не конец.
```

Если нужно ровно столько байтов, сколько в буфере, цикл писать не обязательно: `ReadExactly` дочитает сам или бросит `EndOfStreamException`, если поток закончился раньше.

```csharp run
using System.IO;

var source = new MemoryStream(new byte[] { 1, 2, 3 });
var header = new byte[2];
source.ReadExactly(header);
Console.WriteLine($"{header[0]} {header[1]}, позиция {source.Position}");
try
{
    source.ReadExactly(header);
}
catch (EndOfStreamException)
{
    Console.WriteLine("данных не хватило");
}
```

```text output
1 2, позиция 2
данных не хватило
```

```bug csa-q-393
При чтении из сети программа иногда теряет конец файла. Какая строка останавливает её слишком рано?
---
int read;
do
{
    read = source.Read(buffer);
    target.Write(buffer, 0, read);
} while (read == buffer.Length); <-
> Сеть вправе отдать половину буфера и продолжить позже. Конец потока — только ноль: `while (read > 0)`.
```

## Владение потоком

Обёртки вроде `StreamWriter` по умолчанию закрывают поток вместе с собой. Если поток нужен дальше, передают `leaveOpen: true`.

## Ограничения

`MemoryStream` держит всё в памяти. Для больших файлов и сети читают кусками. Настоящие файлы на сайте недоступны.

```work
Read вернул не всё
На своём компьютере работало всегда, а по сети приходили обрезанные картинки. `Read` имеет право вернуть меньше, чем просили. С .NET 7 есть `ReadExactly`, он либо прочитает всё, либо скажет. А ещё не забудь `Position = 0` перед повторным чтением.
```

## Что запомнить

- Копирование идёт с текущей позиции.
- Читают в цикле до нуля.
- Следи, кто закрывает поток.
