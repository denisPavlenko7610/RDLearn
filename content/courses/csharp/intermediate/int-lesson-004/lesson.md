# Упаковка и распаковка (boxing)

Число можно положить в переменную типа `object`. Со стороны ничего не изменилось, а на деле появился новый объект, и достать число обратно получится не всяким способом.

## Архив Горизонта

Старый журнал станции складывал всё подряд в массив `object[]`. Иона пытается сложить показания, а программа падает.

## Число в коробке

```csharp run
int number = 5;
object box = number;
number = 9;
Console.WriteLine(box);
Console.WriteLine(number);
```

```text output
5
9
```

Значение скопировано в новый объект — это и есть boxing. Достать его обратно (unboxing) можно только тем же типом.

```csharp run crash
object box = 5;
long value = (long)box;
Console.WriteLine(value);
```

Внутри лежит `int`, а просят `long`: будет `InvalidCastException`. Сначала `(int)box`, потом преобразование.

## Проверить и достать

```csharp run
object[] log = { 3, "стоп", 4 };
int sum = 0;
foreach (object item in log)
{
    if (item is int number) sum += number;
}
Console.WriteLine(sum);
```

```text output
7
```

`is int number` проверяет тип и сразу достаёт значение. Обобщённые коллекции вроде `List<int>` обходятся без коробок.

```quiz csi-q-007
Что происходит при `object o = 42;`?
- [x] Значение копируется в новый объект
- [ ] `o` начинает ссылаться на переменную
- [ ] Число превращается в строку
> Коробка хранит копию.
```

```fill csi-q-008
Достань число из коробки.
---
object box = 12;
int value = [[(int)|(long)|int]]box;
Console.WriteLine(value);
> Распаковывают ровно тем типом, который положили.
```

```compare csharp
int original = 7;
object boxed = original;
original = 8;
int value = (int)boxed;
=== python
original = 7
saved = original
original = 8
value = saved
> В Python целое число уже объект. В C# переход от `int` к `object` упаковывает копию значения.
=== javascript
let original = 7;
const saved = original;
original = 8;
const value = saved;
> В JavaScript здесь копируется примитив. C# при присваивании в `object` создаёт упаковку числа.
=== typescript
let original = 7;
const boxed: unknown = original;
original = 8;
const value = typeof boxed === "number" ? boxed : 0;
> Тип `unknown` не создаёт объект во время выполнения. C# при приведении `object` к `int` проверяет упакованный тип.
=== java
int original = 7;
Integer boxed = original;
original = 8;
int value = boxed;
> Java автоматически упаковывает число в `Integer` и извлекает его при присваивании. В C# извлечение из `object` здесь записано явно.
=== cpp
int original = 7;
std::any boxed = original;
original = 8;
int value = std::any_cast<int>(boxed);
> В C++ значение сохраняет контейнер `std::any`. В C# упаковка происходит при переходе к `object`.
=== c
int original = 7;
int saved = original;
original = 8;
int value = saved;
> C здесь хранит отдельную копию числа того же типа. В C# можно сохранить число в переменной `object` через упаковку.
=== php
$original = 7;
$saved = $original;
$original = 8;
$value = $saved;
> PHP здесь просто присваивает число. В C# статический тип `object` допускает упаковку значения.
=== go
original := 7
var boxed any = original
original = 8
value := boxed.(int)
> Go хранит значение с его динамическим типом в интерфейсе. В C# число извлекает приведение к `int`.
=== kotlin
var original = 7
val boxed: Any = original
original = 8
val value = boxed as Int
> При упаковке C# сохраняет копию исходного числа. После изменения `original` распаковка возвращает 7.
=== swift
var original = 7
let boxed: Any = original
original = 8
let value = boxed as? Int
> Swift здесь возвращает optional при проверяемом приведении. В C# явное приведение к `int` требует правильного упакованного типа.
=== rust
let mut original = 7_i32;
let boxed: Box<dyn std::any::Any> = Box::new(original);
original = 8;
let value = *boxed.downcast::<i32>().unwrap();
> В Rust выделение через `Box` здесь явно. В C# упаковка значения при присваивании в `object` не требует отдельного вызова.
```

```work
Тысяча коробок в секунду
Одна упаковка ничего не стоит. Но в игре она прячется в коде, который выполняется каждый кадр, и через минуту сборщик мусора устраивает рывок. Профайлер Unity показывает это столбцом GC Alloc: в обычном кадре там хотят видеть ноль.
```

## Что запомнить

- Значимый тип в `object` копируется в новый объект.
- Распаковка требует того же типа.
- `is` безопаснее приведения, `List<T>` не упаковывает.
