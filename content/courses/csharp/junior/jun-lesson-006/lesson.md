# switch и сопоставление с образцом

Когда вариантов много, цепочка `else if` растёт вниз и прячет смысл. `switch` показывает варианты рядом.

## Архив Горизонта

Рен добавил роботам новые команды, и обработчик разросся на два экрана. Одну команду он при этом описал дважды.

## Оператор switch

`switch` сравнивает значение с вариантами `case`. `break` заканчивает ветку, `default` срабатывает, когда ничего не подошло.

```csharp run
string command = "open";

switch (command)
{
    case "open":
    case "unlock":
        Console.WriteLine("Gate opens");
        break;
    case "close":
        Console.WriteLine("Gate closes");
        break;
    default:
        Console.WriteLine("Unknown command");
        break;
}
```

```text output
Gate opens
```

Два `case` подряд ведут в одну ветку. Забытый `break` компилятор заметит сам.

## Выражение switch

Если нужно не действие, а значение, запись короче: слева образец, справа результат, `_` означает «всё остальное».

```csharp run
int energy = 45;

string mode = energy switch
{
    >= 80 => "FULL",
    >= 30 => "NORMAL",
    > 0 => "ECO",
    _ => "OFF"
};

Console.WriteLine(mode);
```

```text output
NORMAL
```

Образец может быть сравнением. Ветки проверяются сверху вниз, и побеждает первая подходящая.

```predict csj-q-011
Что выведет программа?
---
int level = 95;
string name = level switch
{
    > 90 => "max",
    > 50 => "high",
    _ => "low"
};
Console.WriteLine(name);
= max
> Число 95 подходит обеим веткам, срабатывает первая сверху. Поэтому узкие условия ставят выше: если поменять ветки местами, до `> 90` очередь никогда не дойдёт, и компилятор сообщит об ошибке CS8510.
```

```quiz csj-q-012
Что будет, если ни одна ветка выражения `switch` не подошла, а `_` нет?
- [ ] Получится `null`
- [x] Программа остановится с исключением
- [ ] Сработает последняя ветка
> Выражение обязано вернуть значение. Компилятор предупредит, а при запуске появится `SwitchExpressionException`.
```

## Условие с двумя частями

Образцы можно соединять словами `and` и `or`: `>= 6 and < 22`, `"open" or "unlock"`.

```csharp run
int hour = 23;
string shift = hour switch
{
    >= 6 and < 22 => "day",
    _ => "night"
};
Console.WriteLine(shift);
```

```text output
night
```

```compare csharp
char code = 'A';
string label = code switch { 'A' => "ready", _ => "unknown" };
=== python
code = "A"
match code:
    case "A": label = "ready"
    case _: label = "unknown"
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== javascript
const code = "A";
let label;
switch (code) {
    case "A": label = "ready"; break;
    default: label = "unknown";
}
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== typescript
const code: string = String("A");
let label: string;
switch (code) {
    case "A": label = "ready"; break;
    default: label = "unknown";
}
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== java
char code = 'A';
String label = switch (code) { case 'A' -> "ready"; default -> "unknown"; };
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== cpp
char code = 'A';
const char *label;
switch (code) {
    case 'A': label = "ready"; break;
    default: label = "unknown";
}
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== c
char code = 'A';
const char *label;
switch (code) {
    case 'A': label = "ready"; break;
    default: label = "unknown";
}
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== php
$code = "A";
$label = match ($code) { "A" => "ready", default => "unknown" };
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== go
code := 'A'
var label string
switch code {
case 'A': label = "ready"
default: label = "unknown"
}
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== kotlin
val code = 'A'
val label = when (code) { 'A' -> "ready"; else -> "unknown" }
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== swift
let code: Character = "A"
let label = switch code {
case "A": "ready"
default: "unknown"
}
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
=== rust
let code = 'A';
let label = match code { 'A' => "ready", _ => "unknown" };
> В C# выражение `switch` возвращает значение выбранной ветки. Ветка `_` покрывает остальные случаи.
```

```work
Забытый вариант находит компилятор
Добавили новый статус заказа, а в одном из десяти `switch` про него забыли. Выражение `switch` по перечислению без ветки `_` предупредит о пропуске. Поэтому `_` не ставят по привычке: он заглушит предупреждение, и новый статус тихо уйдёт не в ту ветку.
+ новые варианты не теряются
- у перечисления бывают числа без имени, и на такой случай ветка с ошибкой всё же нужна
```

## Что запомнить

- Оператор `switch` выполняет действия, выражение `switch` возвращает значение.
- Ветки проверяются по порядку: узкие условия — выше.
- `_` и `default` ловят всё, что не описано.
