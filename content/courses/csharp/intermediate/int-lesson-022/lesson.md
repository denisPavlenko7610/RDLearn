# Лямбды: функции, которые создают функции

Лямбду можно не только передать, но и вернуть. Тогда из маленьких правил собирают большие, не переписывая их.

## Архив Горизонта

Аравинд описывает в симуляторе, кого пускать на мост: лёгких, заряженных, иногда только местных. Правил шесть, их сочетаний десятки, и писать метод на каждое он не хочет.

## Функция возвращает функцию

```csharp run
Func<int, bool> atLeast50 = AtLeast(50);
Func<int, bool> atLeast90 = AtLeast(90);

Console.WriteLine(atLeast50(70));
Console.WriteLine(atLeast90(70));

static Func<int, bool> AtLeast(int limit) => value => value >= limit;
```

```text output
True
False
```

`AtLeast(50)` ничего не проверяет, а создаёт проверку. Лямбда запомнила свой `limit`.

## Правила складываются

```csharp run
Func<int, bool> charged = value => value >= 50;
Func<int, bool> even = value => value % 2 == 0;

Func<int, bool> both = And(charged, even);
Func<int, bool> notCharged = Not(charged);

Console.WriteLine(both(60));
Console.WriteLine(both(61));
Console.WriteLine(notCharged(10));

static Func<T, bool> And<T>(Func<T, bool> a, Func<T, bool> b) => value => a(value) && b(value);
static Func<T, bool> Not<T>(Func<T, bool> rule) => value => !rule(value);
```

```text output
True
False
True
```

`And` не знает, что проверяют правила. Поэтому он пригодится и для чисел, и для роботов.

```quiz csi-q-043
Когда выполнится тело `value => a(value) && b(value)`?
- [ ] При вызове `And(charged, even)`
- [x] Когда вызовут полученное правило: `both(60)`
- [ ] Сразу после запуска программы
> `And` только собирает новую функцию. Проверка идёт, когда ей дают число.
```

## Цепочка преобразований

```csharp run
Func<string, string> clean = Then(text => text.Trim(), text => text.ToUpper());
Func<string, string> code = Then(clean, text => $"[{text}]");
Console.WriteLine(code("  a7 "));

static Func<string, string> Then(Func<string, string> first, Func<string, string> next)
    => text => next(first(text));
```

```text output
[A7]
```

```predict csi-q-044
Что выведет программа?
---
Func<int, int> plus = x => x + 1;
Func<int, int> twice = x => x * 2;
Func<int, int> chain = x => twice(plus(x));
Console.WriteLine(chain(5));
= 12
> Сначала внутренняя: 5 + 1 = 6, потом удвоение.
```

```compare csharp
Func<int, int> Add(int offset) => n => n + offset;
int value = Add(2)(5);
=== python
def add(offset):
    return lambda n: n + offset
value = add(2)(5)
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== javascript
const add = offset => n => n + offset;
const value = add(2)(5);
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== typescript
const add = (offset: number) => (n: number): number => n + offset;
const value = add(2)(5);
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== java
java.util.function.IntFunction<java.util.function.IntUnaryOperator> add = offset -> n -> n + offset;
int value = add.apply(2).applyAsInt(5);
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== cpp
auto add = [](int offset) { return [offset](int n) { return n + offset; }; };
int value = add(2)(5);
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== c
struct Adder { int offset; };
struct Adder make_adder(int offset) { return (struct Adder){offset}; }
int apply(struct Adder add, int n) { return n + add.offset; }
int value = apply(make_adder(2), 5);
> В C состояние хранится явно в структуре. Лямбда C# захватывает параметр внешнего метода.
=== php
$add = fn(int $offset) => fn(int $n): int => $n + $offset;
$value = $add(2)(5);
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== go
func add(offset int) func(int) int { return func(n int) int { return n + offset } }
value := add(2)(5)
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== kotlin
fun add(offset: Int): (Int) -> Int = { n -> n + offset }
val value = add(2)(5)
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== swift
func add(_ offset: Int) -> (Int) -> Int { { n in n + offset } }
let value = add(2)(5)
> В C# внешний метод возвращает делегат. Вызов `Add(2)` создаёт функцию, прибавляющую 2 к своему аргументу.
=== rust
fn add(offset: i32) -> impl Fn(i32) -> i32 { move |n| n + offset }
let value = add(2)(5);
> Rust `move` переносит захват в возвращаемую функцию. В C# лямбда захватывает параметр без отдельного модификатора.
```

```work
Красиво и непонятно
Цепочка из функций, которые возвращают функции, радует автора и пугает дежурного ночью. Договорённость простая: один уровень можно, для второго нужны имена. И отладчику с именованным методом легче: в следе ошибки видно слово, а не `<>c__DisplayClass`.
```

## Что запомнить

- Функция может вернуть функцию с запомненной настройкой.
- `And`, `Not`, `Then` собирают новое поведение из готового.
- Тело лямбды выполняется при её вызове, а не при создании.
