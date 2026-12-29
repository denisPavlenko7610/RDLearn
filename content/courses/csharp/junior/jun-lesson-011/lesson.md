# Параметры методов: ref, out, params

Метод получает копии чисел, и его изменения наружу не выходят. Когда нужно иначе, это прямо записывают в параметрах.

## Архив Горизонта

Мира разбирает общий набор методов станции. Один возвращает среднее, но теряет признак ошибки. Другой требует семь параметров, из которых важны два.

## Вернуть два ответа

`out` означает: метод обязан записать сюда значение. Так устроен знакомый `TryParse`.

```csharp run
if (TryDivide(10, 4, out double result))
{
    Console.WriteLine(result);
}

Console.WriteLine(TryDivide(10, 0, out _));

static bool TryDivide(double a, double b, out double result)
{
    result = 0;
    if (b == 0) return false;
    result = a / b;
    return true;
}
```

```text output
2.5
False
```

`out _` говорит, что само значение здесь не нужно.

## Изменить переменную снаружи

`ref` передаёт саму переменную, а не копию. Слово пишут и в методе, и в вызове, чтобы изменение не было сюрпризом.

```csharp run
int energy = 50;

AddCopy(energy);
Console.WriteLine(energy);

AddRef(ref energy);
Console.WriteLine(energy);

static void AddCopy(int value) { value += 10; }
static void AddRef(ref int value) { value += 10; }
```

```text output
50
60
```

Обычно проще вернуть новое значение через `return`. `ref` нужен редко.

```quiz csj-q-021
Чем `out` отличается от `ref`?
- [x] `out` метод обязан заполнить, а начальное значение не нужно
- [ ] `out` работает быстрее
- [ ] `ref` нельзя менять внутри метода
> `ref` получает переменную с готовым значением и может её изменить. `out` только возвращает результат.
```

## Необязательные параметры и params

Параметр со значением по умолчанию можно не передавать. `params` принимает сколько угодно значений.

```csharp run
Console.WriteLine(Label("A7"));
Console.WriteLine(Label("A7", "repair"));
Console.WriteLine(Sum(1, 2, 3));
Console.WriteLine(Sum());

static string Label(string name, string state = "ready") => $"{name}: {state}";

static int Sum(params int[] values)
{
    int sum = 0;
    foreach (int value in values) sum += value;
    return sum;
}
```

```text output
A7: ready
A7: repair
6
0
```

```predict csj-q-022
Что выведет программа?
---
Console.WriteLine(Power(3));
Console.WriteLine(Power(3, 3));

static int Power(int number, int times = 2)
{
    int result = 1;
    for (int i = 0; i < times; i++) result *= number;
    return result;
}
= 9
= 27
> В первом вызове `times` взял значение по умолчанию, то есть 2.
```

```compare csharp
void Increment(ref int value) => value++;
int count = 2;
Increment(ref count);
=== python
def increment(value):
    return value + 1
count = increment(2)
> Python возвращает новый результат. C# `ref` позволяет обновить переменную вызывающего кода.
=== javascript
function increment(value) { return value + 1; }
let count = increment(2);
> JavaScript возвращает новый результат. C# `ref` меняет переменную через параметр.
=== typescript
function increment(value: number): number { return value + 1; }
let count = increment(2);
> TypeScript возвращает новый результат. C# `ref` меняет переменную через параметр.
=== java
static int increment(int value) { return value + 1; }
int count = increment(2);
> Java передаёт `int` по значению. C# позволяет запросить передачу переменной через `ref`.
=== cpp
void increment(int& value) { ++value; }
int count = 2;
increment(count);
> В C++ ссылочность видна в сигнатуре. В C# `ref` пишется также в вызове.
=== c
void increment(int *value) { ++*value; }
int count = 2;
increment(&count);
> В C передаётся адрес и разыменовывается указатель. C# явно помечает передачу переменной через `ref`.
=== php
function increment(int &$value): void { $value++; }
$count = 2;
increment($count);
> В C# маркер `ref` нужен и при объявлении, и при вызове.
=== go
func increment(value *int) { *value += 1 }
count := 2
increment(&count)
> Go передаёт адрес переменной. C# использует `ref` в обоих местах.
=== kotlin
fun increment(value: Int) = value + 1
val count = increment(2)
> Kotlin возвращает новый результат. C# `ref` меняет переменную через параметр.
=== swift
func increment(_ value: inout Int) { value += 1 }
var count = 2
increment(&count)
> В Swift `inout` сочетается с `&` в вызове. C# в обоих местах использует `ref`.
=== rust
fn increment(value: &mut i32) { *value += 1; }
let mut count = 2;
increment(&mut count);
> Изменяемая ссылка Rust служит похожей цели. В C# `ref` даёт доступ к исходной переменной.
```

```work
Два ответа возвращают одним предметом
`out` остался в методах вида `TryParse`, где ответ «получилось ли» и само значение. В своём коде чаще возвращают кортеж или запись: у частей ответа есть имена, и передать их дальше проще. А `ref` встречается редко, в играх и быстрых расчётах, где копировать большую структуру дорого.
--- csharp
(int min, int max) range = FindRange(temperatures);
```

## Что запомнить

- `out` возвращает дополнительный результат, `ref` меняет переменную вызывающего кода.
- Значение по умолчанию делает параметр необязательным.
- `params` собирает переданные значения в массив.
