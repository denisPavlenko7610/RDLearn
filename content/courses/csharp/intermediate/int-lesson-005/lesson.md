# Неизменяемые типы: init и with

Объект, который нельзя изменить, никто не испортит по дороге. Вместо правки получают новую копию с одним отличием.

## Архив Горизонта

Кто-то из служб изменил общий объект настроек, и остальные станции узнали об этом слишком поздно. Мира предлагает запретить правки задним числом.

## Только чтение после создания

```csharp run
var config = new Config { Name = "Север", Limit = 40 };
Console.WriteLine(config.Limit);

class Config
{
    public string Name { get; init; } = "";
    public int Limit { get; init; }
}
```

```text output
40
```

`init` разрешает задать свойство при создании. Строка `config.Limit = 50;` после этого не скомпилируется. Проверь: запусти пример, а потом задай лимит 50 сразу при создании и убери вторую строку.

```csharp run broken
var config = new Config { Limit = 40 };
config.Limit = 50;

class Config { public int Limit { get; init; } }
```

## Новая версия вместо правки

```csharp run
var old = new Config("Север", 40);
var next = old with { Limit = 50 };
Console.WriteLine(old.Limit);
Console.WriteLine(next.Limit);
Console.WriteLine(next.Name);

record Config(string Name, int Limit);
```

```text output
40
50
Север
```

`with` делает копию record и меняет только названные свойства. Копия неглубокая: если внутри лежит список, он общий.

```quiz csi-q-009
У record есть свойство-список. Что сделает `with` с этим списком?
- [x] Обе записи будут ссылаться на один список
- [ ] Список скопируется целиком
- [ ] Список очистится
> `with` копирует ссылку.
```

```predict csi-q-010
Что выведет программа?
---
var a = new R(1);
var b = a with { N = 2 };
Console.WriteLine(a.N);
record R(int N);
= 1
> Исходная запись не изменилась.
```

```compare csharp
var original = new Reading(7);
var copy = original with { Value = 9 };
record Reading(int Value);
=== python
from dataclasses import dataclass, replace
@dataclass(frozen=True)
class Reading:
    value: int
original = Reading(7)
copy = replace(original, value=9)
> Выражение `with` оставляет исходную запись C# со значением 7 и создаёт новую со значением 9.
=== javascript
const original = Object.freeze({ value: 7 });
const copy = Object.freeze({ ...original, value: 9 });
> JavaScript создаёт новый объект разворачиванием свойств. Запись C# использует выражение `with`.
=== typescript
const original = { value: 7 } as const;
const copy = { ...original, value: 9 } as const;
> TypeScript ограничивает запись при проверке типов. У C# инициализацию свойства записи ограничивает `init`.
=== java
record Reading(int value) {}
var original = new Reading(7);
var copy = new Reading(9);
> Java здесь ещё раз вызывает конструктор. C# `with` копирует остальные данные записи.
=== cpp
struct Reading { int value; };
const Reading original{7};
const Reading copy{9};
> C++ объявляет здесь две константы. C# `with` строит новое значение из старой записи.
=== c
struct Reading { int value; };
const struct Reading original = {7};
const struct Reading copy = {9};
> В C новое значение задано вручную. C# `with` копирует запись и меняет перечисленные свойства.
=== php
final readonly class Reading { public function __construct(public int $value) {} }
$original = new Reading(7);
$copy = new Reading(9);
> PHP создаёт новый объект вызовом конструктора. C# `with` сохраняет остальные данные исходной записи.
=== go
type Reading struct { Value int }
original := Reading{Value: 7}
copy := original
copy.Value = 9
> В Go в примере меняется поле уже скопированной структуры. C# `with` сразу создаёт копию с изменением.
=== kotlin
data class Reading(val value: Int)
val original = Reading(7)
val copy = original.copy(value = 9)
> Выражение `with` оставляет исходную запись C# со значением 7 и создаёт новую со значением 9.
=== swift
struct Reading { let value: Int }
let original = Reading(value: 7)
let copy = Reading(value: 9)
> Swift здесь инициализирует новую структуру. В C# `with` копирует остальные свойства записи.
=== rust
struct Reading { value: i32 }
let original = Reading { value: 7 };
let copy = Reading { value: 9, ..original };
> В Rust запись `..original` берёт остальные поля. В C# похожую задачу решает `with`.
```

```work
Кто поменял цену
Когда объект неизменяемый, вопрос «кто его испортил» не возникает. Старая версия остаётся старой, и её можно положить в историю, сравнить с новой или спокойно отдать другому потоку. Поэтому сообщения, события и настройки в проектах почти всегда записи.
```

## Что запомнить

- `init` запрещает менять свойство после создания.
- `with` создаёт изменённую копию record.
- Неизменяемость внешнего объекта не защищает вложенный список.
