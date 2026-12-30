# Сравнение объектов: Equals и record

Два пропуска с одинаковым номером: это один и тот же пропуск или просто похожие? Знак `==` в C# отвечает на этот вопрос по-разному.

## Архив Горизонта

Шлюз не пускает сотрудника: пропуск совпадает буква в букву, а система твердит «не тот». Кай хочет знать, что именно она сравнивает.

## Два объекта с одинаковыми данными

```csharp run
Pass a = new Pass("A7");
Pass b = new Pass("A7");
Console.WriteLine(a == b);
Console.WriteLine(a.Code == b.Code);

class Pass
{
    public string Code { get; }
    public Pass(string code) { Code = code; }
}
```

```text output
False
True
```

Для класса `==` по умолчанию спрашивает: это один и тот же объект? Строки сравниваются по содержимому, потому что так устроен `string`.

## Record сравнивает данные

Строка `record Pass(string Code);` объявляет ссылочный тип со свойством `Code` и сравнением по значениям.

```csharp run
var a = new Pass("A7");
var b = new Pass("A7");
Console.WriteLine(a == b);
Console.WriteLine(ReferenceEquals(a, b));

record Pass(string Code);
```

```text output
True
False
```

```quiz csi-q-005
Два объекта `class Pass` с одинаковым `Code`. Что даст `a.Equals(b)` без своей реализации?
- [x] False
- [ ] True
- [ ] Ошибку компиляции
> Базовый `Equals` тоже сравнивает ссылки.
```

```predict csi-q-006
Что выведет программа?
---
string x = "ok";
string y = "o" + "k";
Console.WriteLine(x == y);
= True
> Строки сравниваются по содержимому.
```

## Сломай и почини

Списку нужно найти пропуск по коду, а `Contains` отвечает `False`. Замени `class Pass` на `record Pass`, сохранив свойство.

```csharp run
var list = new System.Collections.Generic.List<Pass> { new Pass("B2") };
Console.WriteLine(list.Contains(new Pass("B2")));

class Pass
{
    public string Code { get; }
    public Pass(string code) { Code = code; }
}
```

```text output
False
```

```compare csharp
bool equal = new Reading(7) == new Reading(7);
record Reading(int Value);
=== python
from dataclasses import dataclass
@dataclass
class Reading:
    value: int
equal = Reading(7) == Reading(7)
> Два отдельных экземпляра записи C# с одинаковыми данными считаются равными. Здесь результат равен `true`.
=== javascript
const a = { value: 7 }, b = { value: 7 };
const equal = a.value === b.value;
> Сравнение самих объектов в JavaScript проверило бы идентичность. Запись C# автоматически сравнивает данные.
=== typescript
const a = { value: 7 }, b = { value: 7 };
const equal = a.value === b.value;
> Форма типа в TypeScript не меняет семантику сравнения объектов. Запись C# получает сравнение данных автоматически.
=== java
record Reading(int value) {}
boolean equal = new Reading(7).equals(new Reading(7));
> Запись Java сравнивает данные через `equals`. Запись C# поддерживает также `==`.
=== cpp
struct Reading {
    int value;
    bool operator==(const Reading&) const = default;
};
bool equal = Reading{7} == Reading{7};
> В C++ сравнение полей здесь включается через `= default`. У записи C# оно генерируется автоматически.
=== c
struct Reading { int value; };
struct Reading a = {7}, b = {7};
int equal = a.value == b.value;
> В C здесь сравнивается каждое нужное поле. Запись C# генерирует сравнение данных.
=== php
class Reading { public function __construct(public int $value) {} }
$equal = new Reading(7) == new Reading(7);
> PHP `==` сравнивает здесь класс и свойства объектов. В C# сравнение данных в этом примере определяет именно тип `record`.
=== go
type Reading struct { Value int }
equal := Reading{7} == Reading{7}
> Два отдельных экземпляра записи C# с одинаковыми данными считаются равными. Здесь результат равен `true`.
=== kotlin
data class Reading(val value: Int)
val equal = Reading(7) == Reading(7)
> Два отдельных экземпляра записи C# с одинаковыми данными считаются равными. Здесь результат равен `true`.
=== swift
struct Reading: Equatable { let value: Int }
let equal = Reading(value: 7) == Reading(value: 7)
> Два отдельных экземпляра записи C# с одинаковыми данными считаются равными. Здесь результат равен `true`.
=== rust
#[derive(PartialEq)]
struct Reading { value: i32 }
let equal = Reading { value: 7 } == Reading { value: 7 };
> Два отдельных экземпляра записи C# с одинаковыми данными считаются равными. Здесь результат равен `true`.
```

```work
Одинаковые письма
Сервис слал одно уведомление дважды: в наборе лежали два объекта с одинаковыми данными, и для программы они были разными. Замена класса на `record` убрала дубли одной строкой. А для сущностей с номером, вроде заказа, равенство считают только по номеру.
```

## Что запомнить

- У классов `==` и `Equals` по умолчанию сравнивают ссылки.
- `record` сравнивает значения свойств.
- `ReferenceEquals` всегда спрашивает про сам объект.
