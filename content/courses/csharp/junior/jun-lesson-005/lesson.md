# Nullable-типы и операторы ?. и ??

Ноль градусов и «датчик молчит» — разные вещи. В C# отсутствие значения записывают словом `null`, и для работы с ним есть короткие операторы.

## Архив Горизонта

Ночью один датчик отключился, а в отчёте стоит ноль. Утром из-за этого нуля едва не включили обогрев всего перрона.

## Число, которого может не быть

Знак `?` после типа разрешает хранить `null`. `HasValue` отвечает, есть ли значение, а `Value` его достаёт.

```csharp run
int? north = 0;
int? east = null;

Console.WriteLine(north.HasValue);
Console.WriteLine(east.HasValue);
Console.WriteLine(north.Value + 5);
```

```text output
True
False
5
```

Прочитать `Value`, когда значения нет, нельзя: программа остановится.

```csharp run crash
int? east = null;
Console.WriteLine(east.Value);
```

## Запасное значение

`a ?? b` возвращает `a`, если значение есть, иначе `b`.

```csharp run
int? saved = null;
int? measured = 18;

Console.WriteLine(saved ?? 20);
Console.WriteLine(measured ?? 20);
```

```text output
20
18
```

## Обращение, которое не падает

У пустой ссылки нельзя спросить длину. `?.` сначала проверяет ссылку: если там `null`, результат тоже `null`.

```csharp run
string? note = null;
string? title = "gate";

Console.WriteLine(note?.Length ?? 0);
Console.WriteLine(title?.Length ?? 0);
```

```text output
0
4
```

```predict csj-q-009
Что выведет программа?
---
int? a = null;
int? b = 0;
Console.WriteLine(a ?? 7);
Console.WriteLine(b ?? 7);
= 7
= 0
> Ноль — это настоящее значение, поэтому запасное не понадобилось.
```

```quiz csj-q-010
Когда лучше взять `int?`, а не `int`?
- [ ] Когда число может быть отрицательным
- [x] Когда данных может не быть и это важно показать
- [ ] Когда число очень большое
> `int?` отличает «ноль» от «неизвестно». Для больших чисел есть `long`.
```

```compare csharp
int? reading = null;
int value = reading ?? 10;
=== python
reading = None
value = 10 if reading is None else reading
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== javascript
const withFallback = reading => reading ?? 10;
const value = withFallback(null);
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== typescript
const withFallback = (reading: number | null) => reading ?? 10;
const value = withFallback(null);
> В TypeScript тип объединяет число и `null`. C# записывает nullable-число как `int?`.
=== java
Integer reading = null;
int value = java.util.Objects.requireNonNullElse(reading, 10);
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== cpp
std::optional<int> reading;
int value = reading.value_or(10);
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== c
const int *reading = NULL;
int value = reading ? *reading : 10;
> В C отсутствие здесь обозначает нулевой указатель. В C# `int?` может хранить число или `null`.
=== php
$reading = null;
$value = $reading ?? 10;
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== go
var reading *int
value := 10
if reading != nil { value = *reading }
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== kotlin
val reading: Int? = null
val value = reading ?: 10
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== swift
let reading: Int? = nil
let value = reading ?? 10
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
=== rust
let reading: Option<i32> = None;
let value = reading.unwrap_or(10);
> В C# оператор `??` берёт запасное значение только при `null`. Ноль считается обычным показанием.
```

```work
Пусть компилятор спрашивает за тебя
В современных проектах включена проверка `Nullable`: `string` не должен быть пустым, а `string?` может. Забыл проверить — компилятор предупредит ещё до запуска. Многие команды превращают это предупреждение в ошибку сборки.

Знак `!` говорит компилятору «поверь мне». На ревью каждый такой знак просят объяснить.
```

## Что запомнить

- `int?` хранит число или `null`.
- `??` даёт запасное значение, `?.` безопасно обращается к объекту.
- Перед `Value` убедись, что значение есть.
