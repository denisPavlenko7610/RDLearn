# Структуры (struct)

Поле структуры поменяли, программа не ругалась, а значение осталось прежним. Так бывает, когда меняют копию.

## Архив Горизонта

Рен поправил показания датчика в списке, а на пульте всё по-старому. Датчик описан структурой, и менял Рен, оказывается, копию.

## Структура копируется целиком

```csharp run
Point a = new Point { X = 1 };
Point b = a;
b.X = 5;
Console.WriteLine(a.X);
Console.WriteLine(b.X);

struct Point { public int X; }
```

```text output
1
5
```

Замени `struct` на `class`, и первая строка покажет `5`.

## Копия в методе и в списке

Метод тоже получает копию структуры. Чтобы изменения остались, верни результат и сохрани его.

```csharp run
Sensor[] sensors = new Sensor[1];
Sensor copy = sensors[0];
copy.Value = 7;
Console.WriteLine(sensors[0].Value);
sensors[0] = copy;
Console.WriteLine(sensors[0].Value);

struct Sensor { public int Value; }
```

```text output
0
7
```

```quiz csi-q-003
`var p = list[0];` для списка структур. Что такое `p`?
- [x] Копия элемента
- [ ] Ссылка на элемент
- [ ] Ссылка на весь список
> Изменения `p` попадут в список только после `list[0] = p;`.
```

```predict csi-q-004
Здесь `(Level: 1, Name: "A")` — кортеж: два значения в одной переменной. Что выведет программа?
---
var a = (Level: 1, Name: "A");
var b = a;
b.Level = 2;
Console.WriteLine(a.Level);
= 1
> Кортеж — тоже значимый тип.
```

## Сломай и почини

Заряд должен вырасти, а печатается 0. Допиши сохранение результата: `unit = Charge(unit);`.

```csharp run
Unit unit = new Unit();
Charge(unit);
Console.WriteLine(unit.Power);

static Unit Charge(Unit u) { u.Power += 10; return u; }
struct Unit { public int Power; }
```

```text output
0
```

```compare csharp
var original = new Point { X = 10 };
var copy = original;
copy.X = 20;
struct Point { public int X; }
=== python
from dataclasses import dataclass, replace
@dataclass
class Point:
    x: int
original = Point(10)
copy = replace(original, x=20)
> Python явно создаёт новый объект. В C# присваивание структуры копирует значение.
=== javascript
const original = { x: 10 };
const copy = { ...original };
copy.x = 20;
> Разворачивание свойств создаёт отдельный объект. В C# для структуры из одного числа достаточно присваивания.
=== typescript
const original: { x: number } = { x: 10 };
const copy = { ...original };
copy.x = 20;
> Тип описывает поля объекта. Для копии в TypeScript нужен, например, новый объект через разворачивание.
=== java
record Point(int x) {}
var original = new Point(10);
var copy = new Point(20);
> Java `record` в примере создаёт отдельные неизменяемые объекты. Структура C# в примере копируется при присваивании.
=== cpp
struct Point { int x; };
Point original{10};
Point copy = original;
copy.x = 20;
> В примере структура хранит одно число. Копия получает 20, а значение исходного поля остаётся 10.
=== c
struct Point { int x; };
struct Point original = {10};
struct Point copy = original;
copy.x = 20;
> В примере структура хранит одно число. Копия получает 20, а значение исходного поля остаётся 10.
=== php
$original = (object)["x" => 10];
$copy = clone $original;
$copy->x = 20;
> В PHP здесь нужен `clone`. Структура C# копируется при присваивании.
=== go
type Point struct { X int }
original := Point{X: 10}
copy := original
copy.X = 20
> В примере структура хранит одно число. Копия получает 20, а значение исходного поля остаётся 10.
=== kotlin
data class Point(var x: Int)
val original = Point(10)
val copy = original.copy(x = 20)
> В Kotlin вызывается `copy`. Для структуры C# присваивание уже создаёт независимое значение.
=== swift
struct Point { var x: Int }
let original = Point(x: 10)
var copy = original
copy.x = 20
> В примере структура хранит одно число. Копия получает 20, а значение исходного поля остаётся 10.
=== rust
#[derive(Clone, Copy)]
struct Point { x: i32 }
let original = Point { x: 10 };
let mut copy = original;
copy.x = 20;
> В Rust копирование этого типа при присваивании разрешает `Copy`. У структуры C# это обычное поведение.
```

```work
Тот самый transform.position.x
В Unity строка `transform.position.x = 5` не компилируется, и это спасение: `position` отдаёт копию структуры. Правят так: взять копию, изменить, вернуть обратно. Свои структуры делают маленькими и `readonly`, чтобы про копии вообще не думать.
```

## Что запомнить

- `=` и передача в метод копируют структуру.
- Изменённую копию нужно сохранить обратно.
- Маленькие неизменяемые структуры безопаснее всего.
