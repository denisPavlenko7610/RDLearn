# Строки

Одни числа на экране никто не прочитает. Научимся собирать из данных понятные сообщения.

## Архив Горизонта

Антенна поймала сообщение: `  delta `. Лишние пробелы, маленькие буквы, но Иона узнаёт позывной: так звали робота, который неделю назад не вернулся. Приведи запись к одному виду, чтобы найти её в журнале.

## Вставь значение в текст

```csharp run
string name = "R2";
int charge = 64;

Console.WriteLine($"Robot {name}: {charge}%");
Console.WriteLine($"After patrol: {charge - 20}%");
```

```text output
Robot R2: 64%
After patrol: 44%
```

Знак `$` перед кавычкой включает подстановку: всё, что стоит в фигурных скобках, C# вычислит и вставит в текст. Называется это интерполяцией. Внутри может быть не только имя, но и целое выражение.

Убери `$` в первой строке и посмотри, что получится.

## Что умеет строка

```csharp run
string raw = "  delta ";
string clean = raw.Trim().ToUpper();

Console.WriteLine(clean);
Console.WriteLine(clean.Length);
Console.WriteLine(clean.Contains("ELT"));
```

```text output
DELTA
5
True
```

После точки пишут то, что ты хочешь от строки: `Trim()` убирает пробелы по краям, `ToUpper()` делает буквы большими, `Contains()` ищет кусочек внутри. Вызовы можно ставить цепочкой, они сработают слева направо.

`Length` — это не действие, а готовое свойство, поэтому круглых скобок у него нет.

```order
Очисти позывной и выведи его большими буквами.
1. string raw = " nova ";
2. string trimmed = raw.Trim();
3. string loud = trimmed.ToUpper();
4. Console.WriteLine(loud);
> Каждая строка берёт то, что подготовила предыдущая.
```

## Строка не меняется

```csharp run
string signal = "ready";
signal.ToUpper();
Console.WriteLine(signal);
```

```text output
ready
```

Странно? `ToUpper()` не трогает исходную строку, а возвращает новую. Мы её никуда не положили, и она потерялась. Исправь вторую строку так, чтобы результат сохранился.

```quiz cs-q-007
Чему равен `Length` у строки `"A B"`?
- [ ] 2
- [x] 3
- [ ] 5
> Пробел — такой же символ, как буквы. А кавычки в строку не входят.
```

```fill cs-q-019
Нужно вывести, сколько букв в позывном. Выбери слово.
---
string call = "NOVA";
Console.WriteLine(call.[[Length|Length()|Trim()]]);
> `Length` — свойство, скобки ему не нужны. `Trim()` вернул бы саму строку, а не её длину.
```

## Что запомнить

- `$"Robot {name}"` подставляет значение прямо в текст.
- Методы строки возвращают новую строку, поэтому результат нужно сохранить.
- `Length` пишется без скобок, `Trim()` и `ToUpper()` — со скобками.

Подробнее: [интерполяция строк](https://learn.microsoft.com/dotnet/csharp/language-reference/tokens/interpolated) и [работа со строками](https://learn.microsoft.com/dotnet/csharp/programming-guide/strings/).
