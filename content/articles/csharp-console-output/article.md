# Вывод текста в C#

Чтобы вывести значение в консольном приложении C#, вызови `Console.WriteLine(value)`: метод печатает значение и переходит на новую строку. `Console.Write(value)` печатает значение без переноса, а передать можно как текст, так и переменную.

```csharp
using System;

string heading = "Отчёт";
Console.WriteLine(heading);
Console.Write("Записей: ");
Console.WriteLine(3);
Console.WriteLine();
Console.WriteLine("Готово");
```

Ожидаемый вывод:

```text
Отчёт
Записей: 3

Готово
```

## Использовать Write и WriteLine

`WriteLine` добавляет переход на новую строку. После `Write` следующий вывод продолжится на той же строке. Вызов `WriteLine()` без аргумента выводит пустую строку.

## Сравнить вывод с другими языками

```compare csharp
Console.WriteLine("Ready");
=== python
print("Ready")
> Обе команды переходят на новую строку. Для вывода без переноса в Python задают `end=""`, а в C# вызывают `Console.Write`.
=== javascript typescript
console.log("Ready");
> В C# имя класса `Console` начинается с заглавной буквы. Метод `WriteLine` завершает строку.
=== java
System.out.println("Ready");
> Вместо `System.out.println` в C# используют `Console.WriteLine`. Для вывода без переноса пара к нему — `Console.Write`.
=== cpp
std::cout << "Ready" << "\n";
> В C++ перенос здесь задан явно. В C# его добавляет сам метод `WriteLine`.
=== c
puts("Ready");
> Как и `puts`, метод `WriteLine` завершает строку. Для вывода без переноса в C# есть `Write`.
=== php
echo "Ready", PHP_EOL;
> В PHP здесь нужен явный разделитель строк. В C# его добавляет `WriteLine`.
=== go
fmt.Println("Ready")
> В Go за перенос отвечает `Println`, в C# — `WriteLine`. Без переноса используют `Print` и `Write` соответственно.
=== kotlin
println("Ready")
> Обе команды завершают строку. В C# укажи класс `Console` и имя метода `WriteLine`.
=== swift
print("Ready")
> В Swift перенос можно убрать аргументом `terminator: ""`. В C# для этого меняют метод на `Write`.
=== rust
println!("Ready");
> В Rust `println!` — макрос, а в C# `WriteLine` — метод. Восклицательный знак в C# не нужен.
```

## Если не работает

- Ошибка `CS0103` для `Console`: добавь `using System;` в начало файла или пиши полное имя `System.Console`.
- Текст после `Write` оказался на той же строке: это ожидаемо; используй `WriteLine`, если нужен переход на новую строку.
