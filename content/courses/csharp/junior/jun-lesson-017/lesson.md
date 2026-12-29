# Перечисления (enum)

Если у значения несколько заранее известных вариантов, их перечисляют в `enum`. Опечатка в таком имени не доживёт до запуска.

## Архив Горизонта

Состояние шлюза хранили текстом. Кто-то написал `"cloosed"`, и проверка неделю считала шлюз открытым. Кай не в восторге.

## Варианты с именами

```csharp run
GateState state = GateState.Closed;

Console.WriteLine(state);
Console.WriteLine(state == GateState.Closed);

state = GateState.Open;
Console.WriteLine(state);

enum GateState
{
    Closed,
    Opening,
    Open,
    Broken
}
```

```text output
Closed
True
Open
```

Переменная типа `GateState` принимает только перечисленные варианты. Попробуй написать `GateState.Cloosed`: компилятор сразу покажет ошибку.

## Внутри — числа

```csharp run
Console.WriteLine((int)Priority.Low);
Console.WriteLine((int)Priority.High);
Console.WriteLine(Priority.High > Priority.Low);

enum Priority
{
    Low = 1,
    Normal = 5,
    High = 10
}
```

```text output
1
10
True
```

Без явных чисел счёт идёт с нуля: первый вариант — `0`, следующий — `1`.

```quiz csj-q-033
Поле типа `GateState` создали и ничего не присвоили. Чему оно равно, если варианты идут без чисел?
- [x] Первому варианту
- [ ] `null`
- [ ] Последнему варианту
> Значение по умолчанию — ноль, а ноль достаётся первому варианту. Поэтому первым ставят безопасное состояние.
```

## enum и switch

Перечисление хорошо сочетается с выражением `switch`: все варианты на виду.

```csharp run
Console.WriteLine(Next(Light.Red));
Console.WriteLine(Next(Light.Green));

static Light Next(Light light) => light switch
{
    Light.Red => Light.Green,
    Light.Green => Light.Yellow,
    _ => Light.Red
};

enum Light { Red, Yellow, Green }
```

```text output
Green
Yellow
```

```predict csj-q-034
Что выведет программа?
---
Mode mode = Mode.Eco;
mode++;
Console.WriteLine(mode);

enum Mode { Off, Eco, Full }
= Full
> Внутри `Eco` — это 1. Прибавили единицу и получили 2, то есть `Full`.
```

```compare csharp
Mode mode = Mode.Ready;
enum Mode { Ready, Busy }
=== python
from enum import Enum
class Mode(Enum):
    READY = 0
    BUSY = 1
mode = Mode.READY
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== javascript
const Mode = Object.freeze({ Ready: 0, Busy: 1 });
const mode = Mode.Ready;
> Заморозка объекта JavaScript защищает его свойства. В C# `enum` также объявляет отдельный тип.
=== typescript
enum Mode { Ready, Busy }
const mode = Mode.Ready;
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== java
enum Mode { READY, BUSY }
Mode mode = Mode.READY;
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== cpp
enum class Mode { Ready, Busy };
Mode mode = Mode::Ready;
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== c
enum Mode { MODE_READY, MODE_BUSY };
enum Mode mode = MODE_READY;
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== php
enum Mode { case Ready; case Busy; }
$mode = Mode::Ready;
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== go
type Mode int
const (
    Ready Mode = iota
    Busy
)
mode := Ready
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== kotlin
enum class Mode { Ready, Busy }
val mode = Mode.Ready
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== swift
enum Mode { case ready, busy }
let mode = Mode.ready
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
=== rust
enum Mode { Ready, Busy }
let mode = Mode::Ready;
> В C# перечисление даёт имена допустимым состояниям протокола. Без явных значений `Ready` получает 0, `Busy` — 1.
```

```work
Числа за именами сохраняются в базе
В базе вместо `Shipped` часто лежит `2`. Стоит вставить новый вариант в середину списка, и все старые заказы поменяют статус. Поэтому числа пишут явно или добавляют варианты только в конец. Ноль оставляют для «не указано»: именно он окажется там, где про поле забыли.
--- csharp
enum OrderStatus { Unknown = 0, Paid = 1, Shipped = 2 }
```

## Что запомнить

- `enum` задаёт закрытый набор вариантов.
- Первый вариант — значение по умолчанию.
- Для выбора по варианту удобно выражение `switch`.
