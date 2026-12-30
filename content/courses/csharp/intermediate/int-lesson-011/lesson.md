# Обобщённые методы

`List<T>` работает с любым типом, и компилятор при этом следит за каждым элементом. Так же можно писать свои методы.

## Архив Горизонта

Для каждой станции завели свой метод «взять последнее значение»: для чисел, для строк, для пропусков. Тела совпадают до буквы. Одну ошибку приходится чинить трижды.

## T вместо типа

```csharp run
int[] charges = { 40, 70 };
string[] names = { "A7", "B2", "C3" };

Console.WriteLine(Last(charges) + 1);
Console.WriteLine(Last(names).ToLower());

static T Last<T>(T[] items) => items[items.Length - 1];
```

```text output
71
c3
```

`T` — место для типа. Компилятор сам понял его по аргументу: из `int[]` вышел `int`, поэтому результат можно складывать, а из `string[]` — строка.

## Почему не object

```csharp run crash
object[] mixed = { "A7", 5 };
string name = (string)Last(mixed);
Console.WriteLine(name);

static object Last(object[] items) => items[items.Length - 1];
```

С `object` ошибка типа обнаружится только при запуске, а числа будут упакованы. С `T` неверное присваивание не соберётся.

```quiz csi-q-021
Есть `static T Create<T>()`. Почему `Create()` не соберётся, а `Create<int>()` соберётся?
- [x] Аргументов нет, и компилятору неоткуда узнать `T`
- [ ] Обобщённые методы всегда вызывают с `<…>`
- [ ] Метод без параметров не может быть обобщённым
> Тип выводится только из аргументов, а не из того, куда кладут результат.
```

## Два типа и значение по умолчанию

```csharp run
Console.WriteLine(Describe("charge", 40));
Console.WriteLine(Describe(7, true));
Console.WriteLine(FirstOrEmpty(new int[0]));
Console.WriteLine(FirstOrEmpty(new string[0]) == null);

static string Describe<TKey, TValue>(TKey key, TValue value) => $"{key}={value}";
static T FirstOrEmpty<T>(T[] items) => items.Length > 0 ? items[0] : default;
```

```text output
charge=40
7=True
0
True
```

`default` — пустое значение типа: `0` для чисел, `false` для `bool`, `null` для ссылок.

```predict csi-q-022
Что выведет программа?
---
int a = 1, b = 2;
Swap(ref a, ref b);
Console.WriteLine($"{a} {b}");
static void Swap<T>(ref T x, ref T y) => (x, y) = (y, x);
= 2 1
> `ref` передаёт сами переменные, а кортеж меняет их местами за одно действие.
```

```compare csharp
T First<T>(T[] values) => values[0];
string value = First(new[] { "A", "B" });
=== python
from typing import TypeVar
T = TypeVar("T")
def first(values: list[T]) -> T:
    return values[0]
value = first(["A", "B"])
> C# определяет `T` по переданному массиву. Для массива строк результат метода имеет тип `string`.
=== javascript
function first(values) { return values[0]; }
const value = first(["A", "B"]);
> JavaScript использует динамические типы. C# сохраняет статическую связь между типом элемента и результатом.
=== typescript
function first<T>(values: T[]): T { return values[0]; }
const value = first(["A", "B"]);
> C# определяет `T` по переданному массиву. Для массива строк результат метода имеет тип `string`.
=== java
static <T> T first(T[] values) { return values[0]; }
String value = first(new String[] {"A", "B"});
> Java объявляет параметр типа перед типом результата. В C# он указывается после имени метода.
=== cpp
template <typename T, std::size_t N> T first(const std::array<T, N>& values) { return values[0]; }
auto value = first(std::array{"A", "B"});
> C# определяет `T` по переданному массиву. Для массива строк результат метода имеет тип `string`.
=== c
#define FIRST(values) ((values)[0])
const char *values[] = {"A", "B"};
const char *value = FIRST(values);
> Макрос C разворачивается в выражение индексации. C# проверяет обобщённый метод как типизированный код.
=== php
function first(array $values): mixed { return $values[0]; }
$value = first(["A", "B"]);
> PHP здесь возвращает `mixed`. В C# `T` связывает тип элемента и результата.
=== go
func first[T any](values []T) T { return values[0] }
value := first([]string{"A", "B"})
> C# определяет `T` по переданному массиву. Для массива строк результат метода имеет тип `string`.
=== kotlin
fun <T> first(values: List<T>): T = values[0]
val value = first(listOf("A", "B"))
> C# определяет `T` по переданному массиву. Для массива строк результат метода имеет тип `string`.
=== swift
func first<T>(_ values: [T]) -> T { values[0] }
let value = first(["A", "B"])
> C# определяет `T` по переданному массиву. Для массива строк результат метода имеет тип `string`.
=== rust
fn first<T>(values: &[T]) -> &T { &values[0] }
let value = first(&["A", "B"]);
> Параметр типа связывает элементы и результат. Rust возвращает заимствование элемента, а C# здесь читает значение элемента массива.
```

```work
Обобщают со второго раза
Первый метод пишут для одного типа. Когда появляется второй почти такой же, их объединяют через `T`. Писать обобщённо сразу невыгодно: угадать, что именно окажется общим, почти не получается, а читать такой код труднее всем.
```

## Что запомнить

- `T` сохраняет настоящий тип, `object` его теряет.
- Тип обычно выводится из аргументов.
- `default` даёт пустое значение любого типа.
