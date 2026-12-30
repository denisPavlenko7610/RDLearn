# Замыкания: что запоминает лямбда

Лямбда видит переменные вокруг себя. Она запоминает не значение, а саму переменную, и отсюда берутся самые странные ошибки.

## Архив Горизонта

На пульте три кнопки: первый, второй и третий шлюз. Любая из них открывает четвёртый, которого нет. Рен дважды проверил провода.

## Общая переменная

```csharp run
int charge = 10;
Func<int> read = () => charge;

charge = 80;
Console.WriteLine(read());

Action drain = () => charge -= 30;
drain();
Console.WriteLine(charge);
```

```text output
80
50
```

`read` вернула 80, а не 10. Лямбда и остальной код работают с одной переменной, и изменения видны в обе стороны. Это называют **замыканием**.

## Три кнопки и один счётчик

```csharp run
using System.Collections.Generic;

var buttons = new List<Action>();
for (int i = 1; i <= 3; i++)
{
    buttons.Add(() => Console.WriteLine($"gate {i}"));
}
foreach (Action press in buttons) press();
```

```text output
gate 4
gate 4
gate 4
```

У цикла `for` одна переменная `i` на все повторы. К моменту нажатия она уже равна 4. Нужна своя копия на каждом шаге: `int number = i;` внутри тела. В `foreach` переменная на каждом шаге новая, и там такой беды нет.

```quiz csi-q-045
Почему копия `int number = i;` помогает, если её объявить внутри цикла, и не помогает снаружи?
- [x] Внутри на каждом шаге создаётся новая переменная
- [ ] Внутри цикла числа копируются, а снаружи нет
- [ ] Снаружи объявить её нельзя
> Замыкание держит переменную. Снаружи она была бы снова одна на всех.
```

## Память между вызовами

```csharp run
Func<int> north = Counter();
Func<int> south = Counter();

Console.WriteLine(north());
Console.WriteLine(north());
Console.WriteLine(south());

static Func<int> Counter()
{
    int count = 0;
    return () => ++count;
}
```

```text output
1
2
1
```

Метод закончился, а `count` живёт, пока жива лямбда. У каждого вызова `Counter()` он свой.

```predict csi-q-046
Что выведет программа?
---
int limit = 5;
Func<int, bool> check = value => value > limit;
limit = 100;
Console.WriteLine(check(50));
= False
> Проверка смотрит на `limit` в момент вызова, а там уже 100.
```

```compare csharp
int step = 2;
Func<int> read = () => step;
step = 5;
int value = read();
=== python
def demo():
    step = 2
    read = lambda: step
    step = 5
    return read()
value = demo()
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== javascript
let step = 2;
const read = () => step;
step = 5;
const value = read();
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== typescript
let step = 2;
const read: () => number = () => step;
step = 5;
const value = read();
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== java
int[] step = {2};
java.util.function.IntSupplier read = () -> step[0];
step[0] = 5;
int value = read.getAsInt();
> Java допускает захват фактически неизменяемой ссылки. C# здесь напрямую захватывает изменяемую локальную переменную.
=== cpp
int step = 2;
auto read = [&step] { return step; };
step = 5;
int value = read();
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== c
int read(const int *step) { return *step; }
int step = 2;
step = 5;
int value = read(&step);
> В C состояние здесь передаётся явным аргументом. В C# лямбда получает доступ к захваченной переменной.
=== php
$step = 2;
$read = function () use (&$step): int { return $step; };
$step = 5;
$value = $read();
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== go
step := 2
read := func() int { return step }
step = 5
value := read()
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== kotlin
var step = 2
val read = { step }
step = 5
val value = read()
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== swift
var step = 2
let read = { step }
step = 5
let value = read()
> Замыкание C# читает захваченную переменную во время вызова. Поэтому оно возвращает 5.
=== rust
let step = std::cell::Cell::new(2);
let read = || step.get();
step.set(5);
let value = read();
> Rust здесь изменяет значение через `Cell` при общем заимствовании. В C# захватывается сама локальная переменная.
```

```work
Лямбда держит всё, что видит
Подписал лямбду на событие, а она захватила весь экран с картинками. Экран закрыт, память занята. В горячем коде лямбду помечают `static`: компилятор тогда не даст ничего захватить случайно, и лишний объект не создаётся.
```

## Что запомнить

- Замыкание держит переменную, а не её значение.
- Для кнопок в `for` делай копию внутри тела цикла.
- Каждый вызов метода создаёт новую память для своих лямбд.
