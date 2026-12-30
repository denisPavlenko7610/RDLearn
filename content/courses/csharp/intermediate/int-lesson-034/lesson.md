# Оператор using

`Dispose` легко забыть, а исключение и вовсе перепрыгнет через него. `using` вызывает его сам.

## Архив Горизонта

Сэм открывает кладовую, берёт какао и закрывает дверь. Но если какао закончилось, он уходит за новым, а дверь остаётся открытой до утра.

## Закрыть при любом выходе

```csharp run
try
{
    using (var door = new Door("store"))
    {
        Console.WriteLine("looking for cocoa");
        throw new InvalidOperationException("no cocoa");
    }
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}

class Door : IDisposable
{
    private readonly string name;
    public Door(string name)
    {
        this.name = name;
        Console.WriteLine($"open {name}");
    }
    public void Dispose() => Console.WriteLine($"close {name}");
}
```

```text output
open store
looking for cocoa
close store
no cocoa
```

Дверь закрылась раньше, чем сработал `catch`. `using` превращается в `try` и `finally`, где вызывается `Dispose`.

## Короткая форма

`using var` закрывает ресурс в конце блока, где он объявлен. Несколько таких строк закрываются в обратном порядке.

```csharp run
Work(true);
Work(false);

static void Work(bool stop)
{
    using var outer = new Door("outer");
    if (stop) return;
    using var inner = new Door("inner");
    Console.WriteLine("inside");
}

class Door : IDisposable
{
    private readonly string name;
    public Door(string name) => this.name = name;
    public void Dispose() => Console.WriteLine($"close {name}");
}
```

```text output
close outer
inside
close inner
close outer
```

Ранний `return` тоже выход: внешняя дверь закрылась, а внутреннюю не успели создать.

```quiz csi-q-067
Метод создаёт ресурс через `using var` и возвращает его. Что получит вызывающий?
- [ ] Рабочий ресурс
- [x] Уже закрытый ресурс
- [ ] `null`
> `Dispose` сработает на выходе из метода. Если ресурс отдают наружу, закрывать его должен получатель.
```

## Не только файлы

`using` подходит для всего, что имеет начало и обязательный конец: подписок, замеров, временных настроек.

```csharp run
Console.WriteLine("start");
using (new Section("tests"))
{
    Console.WriteLine("  one");
}

class Section : IDisposable
{
    private readonly string name;
    public Section(string name)
    {
        this.name = name;
        Console.WriteLine($"[{name}]");
    }
    public void Dispose() => Console.WriteLine($"[/{name}]");
}
```

```text output
start
[tests]
  one
[/tests]
```

```predict csi-q-068
Что выведет программа?
---
using (var a = new Tag("a"))
using (var b = new Tag("b"))
{
    Console.WriteLine("work");
}
class Tag : IDisposable
{
    private readonly string name;
    public Tag(string name) => this.name = name;
    public void Dispose() => Console.WriteLine(name);
}
= work
= b
= a
> Последний открытый закрывается первым.
```

```compare csharp
int value;
using (var stream = new MemoryStream(new byte[] { 7 }))
{
    value = stream.ReadByte();
}
=== python
from io import BytesIO
with BytesIO(bytes([7])) as stream:
    value = stream.read(1)[0]
> C# `using` гарантирует вызов `Dispose` после выхода из блока, в том числе при исключении.
=== javascript
const stream = new ReadableStream({ start(c) { c.enqueue(7); c.close(); } });
const reader = stream.getReader();
let value;
try { ({ value } = await reader.read()); }
finally { reader.releaseLock(); }
> В JavaScript здесь освобождается блокировка чтения. C# `using` вызывает `Dispose` при выходе из блока.
=== typescript
const stream = new ReadableStream<number>({ start(c) { c.enqueue(7); c.close(); } });
const reader = stream.getReader();
let value: number | undefined;
try { ({ value } = await reader.read()); }
finally { reader.releaseLock(); }
> TypeScript здесь явно освобождает блокировку в `finally`. C# `using` вызывает `Dispose` при выходе из блока.
=== java
int value;
try (var stream = new java.io.ByteArrayInputStream(new byte[] {7})) {
    value = stream.read();
}
> C# `using` гарантирует вызов `Dispose` после выхода из блока, в том числе при исключении.
=== cpp
int value;
{
    std::istringstream stream("7");
    stream >> value;
}
> C++ уничтожает локальный объект при выходе из блока. C# `using` вызывает `Dispose` независимо от сборки мусора.
=== c
int value = -1;
FILE *stream = tmpfile();
if (stream != NULL) {
    if (fputc(7, stream) != EOF) { rewind(stream); value = fgetc(stream); }
    fclose(stream);
}
> C закрывает файл явным вызовом `fclose`. C# `using` гарантирует вызов `Dispose` после успешного создания ресурса.
=== php
$stream = fopen("php://memory", "w+");
try { fwrite($stream, chr(7)); rewind($stream); $value = ord(fread($stream, 1)); }
finally { fclose($stream); }
> C# `using` гарантирует вызов `Dispose` после выхода из блока, в том числе при исключении.
=== go
func read() (byte, error) {
    file, err := os.CreateTemp("", "reading-*")
    if err != nil { return 0, err }
    defer os.Remove(file.Name())
    defer file.Close()
    if _, err := file.Write([]byte{7}); err != nil { return 0, err }
    var data [1]byte
    _, err = file.ReadAt(data[:], 0)
    return data[0], err
}
> Go выполняет `defer` при выходе из функции. C# блок `using` может освободить ресурс раньше, при выходе из своего блока.
=== kotlin
val value = byteArrayOf(7).inputStream().use { it.read() }
> C# `using` гарантирует вызов `Dispose` после выхода из блока, в том числе при исключении.
=== swift
import Foundation
let stream = InputStream(data: Data([7]))
stream.open()
defer { stream.close() }
var value: UInt8 = 0
let bytesRead = stream.read(&value, maxLength: 1)
> Swift `defer` закрывает поток при выходе из текущей области. C# `using` сам связывает ресурс с его методом освобождения.
=== rust
use std::io::{Cursor, Read};
let value = {
    let mut stream = Cursor::new([7_u8]);
    let mut data = [0_u8];
    stream.read_exact(&mut data).unwrap();
    data[0]
};
> Rust уничтожает владельца ресурса при выходе из области. В C# вызов `Dispose` задаёт блок `using`.
```

```work
HttpClient это исключение
Привычка писать `using` подводит с `HttpClient`: создавать его на каждый запрос нельзя, закончатся сетевые порты. Его держат один на всё приложение или берут у `IHttpClientFactory`. Исключение редкое, но встретишь его на первой же работе.
```

## Что запомнить

- `using` закрывает ресурс и после ошибки, и после `return`.
- `using var` действует до конца блока.
- Не возвращай из метода то, что в нём же закрывается.
