# Методы строк

Текст из журналов редко приходит в удобном виде. У строк есть методы, которые находят, вырезают и заменяют нужное.

## Архив Горизонта

Карточки архива набирали разные люди: лишние пробелы, разный регистр, точка с запятой вместо запятой. Иона хочет привести их к одному виду.

## Очистить и сравнить

```csharp run
string raw = "  Gate-7 ";
string clean = raw.Trim().ToLower();

Console.WriteLine($"[{clean}]");
Console.WriteLine(clean == "gate-7");
Console.WriteLine($"[{raw}]");
```

```text output
[gate-7]
True
[  Gate-7 ]
```

`Trim` убирает пробелы по краям, `ToLower` переводит буквы в нижний регистр. Методы можно вызывать цепочкой. Исходная строка не изменилась: каждый метод возвращает новую.

```bug
Пробелы не исчезли. Нажми на строку с ошибкой.
---
string name = " A7 ";
name.Trim(); <-
Console.WriteLine($"[{name}]");
> Новая строка появилась, но её никуда не сохранили. Нужно `name = name.Trim();`.
```

## Разделить и собрать

`Split` режет строку по разделителю, `string.Join` склеивает части.

```csharp run
string line = "bolt;nut;wire";
string[] parts = line.Split(';');

Console.WriteLine(parts.Length);
Console.WriteLine(parts[1]);
Console.WriteLine(string.Join(", ", parts));
```

```text output
3
nut
bolt, nut, wire
```

## Найти и вырезать

`IndexOf` возвращает номер первого символа находки или `-1`. `Substring(start)` берёт всё от этого места до конца.

```csharp run
string entry = "error: door is open";
int colon = entry.IndexOf(':');

Console.WriteLine(colon);
Console.WriteLine(entry.Substring(0, colon));
Console.WriteLine(entry.Substring(colon + 2));
Console.WriteLine(entry.Contains("door"));
```

```text output
5
error
door is open
True
```

```quiz csj-q-013
Что вернёт `"robot".IndexOf('x')`?
- [ ] `0`
- [x] `-1`
- [ ] Исключение
> `0` — это номер первого символа, поэтому «не нашлось» обозначают числом `-1`. Проверяй его перед `Substring`.
```

```predict csj-q-014
Что выведет программа?
---
string code = "a-b-c";
Console.WriteLine(code.Replace("-", "").Length);
= 3
> `Replace` вернул строку `abc` без дефисов.
```

```compare csharp
string[] parts = "A,7".Split(',');
string code = parts[0];
=== python
parts = "A,7".split(",")
code = parts[0]
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== javascript
const parts = "A,7".split(",");
const code = parts[0];
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== typescript
const parts: string[] = "A,7".split(",");
const code = parts[0];
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== java
String[] parts = "A,7".split(",");
String code = parts[0];
> Java принимает регулярное выражение как разделитель. В C# здесь передан один символ.
=== cpp
std::istringstream input("A,7");
std::string code;
std::getline(input, code, ',');
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== c
char input[] = "A,7";
char *code = strtok(input, ",");
> C `strtok` меняет буфер. Метод `Split` в C# создаёт массив, сохраняя исходную строку.
=== php
$parts = explode(",", "A,7");
$code = $parts[0];
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== go
parts := strings.Split("A,7", ",")
code := parts[0]
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== kotlin
val parts = "A,7".split(',')
val code = parts[0]
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== swift
let parts = "A,7".split(separator: ",")
let code = parts[0]
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
=== rust
let parts: Vec<&str> = "A,7".split(',').collect();
let code = parts[0];
> В C# `Split` создаёт массив фрагментов. Как и у других массивов, индекс первого элемента — ноль.
```

```work
Сравнивая тексты, говорят как
`"Файл" == "файл"` ложно, а для человека это одно и то же. Приводить обе строки к нижнему регистру не обязательно: сравнению можно назвать правило. Для имён файлов, ключей и команд берут `OrdinalIgnoreCase`, он не зависит от языка системы.
--- csharp
bool same = first.Equals(second, StringComparison.OrdinalIgnoreCase);
```

## Что запомнить

- Методы строк не меняют строку, а возвращают новую.
- `Split` делит, `string.Join` собирает.
- `IndexOf` вернёт `-1`, если искомого нет.
