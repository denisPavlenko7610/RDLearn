# break, continue и do-while

Иногда ответ находится на втором шаге из тысячи, а иногда один элемент нужно пропустить. Циклом можно управлять изнутри.

## Архив Горизонта

Патруль ищет открытый шлюз. Он находит его в начале обхода, но всё равно идёт до конца. Кай спрашивает зачем.

## Остановиться сразу

`break` завершает цикл, в котором стоит.

```csharp run
int[] gates = { 3, 8, 0, 5, 0 };
int found = -1;

for (int i = 0; i < gates.Length; i++)
{
    Console.WriteLine($"Check {i}");
    if (gates[i] == 0)
    {
        found = i;
        break;
    }
}

Console.WriteLine($"Open: {found}");
```

```text output
Check 0
Check 1
Check 2
Open: 2
```

Без `break` цикл дошёл бы до конца и запомнил последний открытый шлюз, а не первый.

## Пропустить шаг

`continue` бросает текущий проход и переходит к следующему.

```csharp run
int[] readings = { 12, -1, 7 };
int sum = 0;

foreach (int reading in readings)
{
    if (reading < 0) continue;
    sum += reading;
}

Console.WriteLine(sum);
```

```text output
19
```

```quiz csj-q-017
`break` стоит во внутреннем цикле. Что остановится?
- [x] Только внутренний цикл
- [ ] Оба цикла
- [ ] Вся программа
> `break` выходит из ближайшего цикла. Внешний продолжит работу.
```

## Сначала сделать, потом спросить

`do-while` проверяет условие после тела, поэтому тело выполнится хотя бы один раз.

```csharp run
int energy = 100;
int pulses = 0;

do
{
    energy += 10;
    pulses++;
}
while (energy < 100);

Console.WriteLine($"{pulses} pulse, {energy}");
```

```text output
1 pulse, 110
```

```predict csj-q-018
Что выведет программа?
---
int n = 5;
do
{
    Console.WriteLine(n);
    n++;
}
while (n < 5);
= 5
> Тело выполнилось до первой проверки. Обычный `while` здесь не вывел бы ничего.
```

```compare csharp
int sum = 0;
for (int n = 1; n <= 4; n++) {
    if (n == 2) continue;
    if (n == 4) break;
    sum += n;
}
=== python
total = 0
for n in range(1, 5):
    if n == 2: continue
    if n == 4: break
    total += n
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== javascript
let sum = 0;
for (let n = 1; n <= 4; n++) {
    if (n === 2) continue;
    if (n === 4) break;
    sum += n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== typescript
let sum: number = 0;
for (let n = 1; n <= 4; n++) {
    if (n === 2) continue;
    if (n === 4) break;
    sum += n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== java
int sum = 0;
for (int n = 1; n <= 4; n++) {
    if (n == 2) continue;
    if (n == 4) break;
    sum += n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== cpp
int sum = 0;
for (int n = 1; n <= 4; n++) {
    if (n == 2) continue;
    if (n == 4) break;
    sum += n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== c
int sum = 0;
for (int n = 1; n <= 4; n++) {
    if (n == 2) continue;
    if (n == 4) break;
    sum += n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== php
$sum = 0;
for ($n = 1; $n <= 4; $n++) {
    if ($n === 2) continue;
    if ($n === 4) break;
    $sum += $n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== go
sum := 0
for n := 1; n <= 4; n++ {
    if n == 2 { continue }
    if n == 4 { break }
    sum += n
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== kotlin
var sum = 0
for (n in 1..4) {
    if (n == 2) continue
    if (n == 4) break
    sum += n
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== swift
var sum = 0
for n in 1...4 {
    if n == 2 { continue }
    if n == 4 { break }
    sum += n
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
=== rust
let mut sum = 0;
for n in 1..=4 {
    if n == 2 { continue; }
    if n == 4 { break; }
    sum += n;
}
> В C# `continue` пропускает оставшуюся часть текущего шага, а `break` завершает цикл. Складываются только 1 и 3.
```

## Как перейти к следующему ряду

На каждом из трёх рядов табло проверяем по два сигнала. Если в ряду первый сигнал отключён, пропускаем весь ряд. Если нашли нужный сигнал, заканчиваем поиск на всём табло. С C# 15 можно поставить перед внешним циклом **метку** — имя с двоеточием — и указать её в команде перехода.

```csharp run
rows: for (int row = 1; row <= 3; row++)
{
    for (int signal = 1; signal <= 2; signal++)
    {
        if (row == 1 && signal == 1) continue rows;
        Console.WriteLine($"{row}.{signal}");
        if (row == 2 && signal == 2) break rows;
    }
}
Console.WriteLine("Done");
```

```text output
2.1
2.2
Done
```

Почему нет `1.2`? Команда `continue rows;` сразу переводит внешний цикл к `row++`. А `break rows;` выводит из обоих циклов к печати `Done`. Убери метку только у `break` и предскажи, какие две строки добавятся. При запуске увидишь, что теперь проверяется и третий ряд.

```work
Вместо флагов — метод и return
Чтобы выйти из двух вложенных циклов, часто заводят переменную `found` и проверяют её в каждом. Проще вынести поиск в отдельный метод: `return` закончит всё сразу и вернёт ответ. С C# 15 внешний цикл можно ещё и подписать меткой и написать `break rows;`.
```

## Что запомнить

- `break` заканчивает ближайший цикл, `continue` — только текущий проход.
- `do-while` выполняет тело минимум один раз.
- Для «ничего не нашлось» заранее задай значение, например `-1`.
