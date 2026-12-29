# Контекстные менеджеры

Цель — освобождать ресурс после выхода из with.

## Архив Горизонта

Рен берёт переносной считыватель на одну проверку. После сигнала ошибки его тоже нужно вернуть на стойку.

## Пример

```python run
class Resource:
    def __enter__(self):
        print("открыт")
        return self

    def __exit__(self, kind, error, trace):
        print("закрыт")
        return False

with Resource():
    print("работа")
```

```text output
открыт
работа
закрыт
```

Контекстный менеджер задаёт вход и выход из блока with. __enter__ подготавливает ресурс, его результат доступен через as. __exit__ закрывает ресурс после успешного входа даже при исключении внутри блока. Возврат True скрывает исключение, False или None пропускает его дальше. Если вход не завершился успешно, __exit__ автоматически не вызовется.

```quiz py-q-207
Когда __exit__ вызывается при ошибке?
- [x] Когда __enter__ завершился и ошибка возникла внутри блока
- [ ] Только если ошибки не было
- [ ] Всегда, даже при ошибке внутри __enter__
> Менеджер должен успешно войти в блок.
```

```compare python
with open(path) as file:
    print(file.read())
=== javascript typescript
const file = await open(path, "r");
try { console.log(await file.readFile("utf8")); }
finally { await file.close(); }
> finally закрывает файл при выходе из try.
=== java
try (var file = java.nio.file.Files.newBufferedReader(path)) {
    System.out.println(file.readLine());
}
> try с ресурсом закрывает читатель автоматически.
=== csharp
using var file = File.OpenText(path);
Console.WriteLine(file.ReadToEnd());
> using освобождает ресурс при выходе из области видимости.
=== c cpp
FILE *file = fopen(path, "r");
if (file) { int ch = fgetc(file); if (ch != EOF) putchar(ch); fclose(file); }
> Ресурс закрывается явным fclose.
=== php
$file = fopen($path, "r");
try { echo stream_get_contents($file); }
finally { fclose($file); }
> finally выполняется после try.
=== go
file, err := os.Open(path)
if err != nil { return err }
defer file.Close()
> defer закрывает файл при выходе из функции.
=== kotlin
java.io.File(path).bufferedReader().use { println(it.readText()) }
> use закрывает читатель после блока.
=== swift
let file = try FileHandle(forReadingFrom: url)
defer { try? file.close() }
> defer вызывает закрытие при выходе из области.
=== rust
let file = std::fs::File::open(path)?;
// Закрывается при освобождении значения.
> Освобождение File закрывает дескриптор.
```

```fill py-q-208
Выполни блок с управляемым ресурсом.
---
[[with|if]] Resource() as resource:
    print(resource)
> with открывает и закрывает контекст.
```

## Найди ошибку

```python run
class Guard:
    def __enter__(self):
        pass

    def __exit__(self, *error):
        return True

with Guard():
    raise ValueError("сбой")
print("продолжили")
```

```text output
продолжили
```

Верни False, если ошибка должна быть видна вызывающему коду.

## Что запомнить

- Менеджер должен успешно войти в блок.
