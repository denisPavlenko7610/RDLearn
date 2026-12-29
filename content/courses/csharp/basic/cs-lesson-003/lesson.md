# Типы данных

Число, текст и ответ «да или нет» компьютер хранит по-разному. Тип переменной говорит ему, с чем он имеет дело.

Типы помогают программе различать число заказа, текстовое название и ответ «да/нет».

## Архив Горизонта

Архивариус Иона разбирает карточку робота A7. Имя, заряд и состояние связи записаны вперемешку, и система отказывается их читать. Каждому полю нужен свой тип.

## Четыре типа на каждый день

```csharp run
string name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;

Console.WriteLine(name);
Console.WriteLine(energy);
Console.WriteLine(water);
Console.WriteLine(online);
```

```text output
A7
80
2.5
True
```

| Тип | Что хранит | Пример |
| --- | --- | --- |
| `string` | текст | `"A7"` |
| `int` | целое число | `80` |
| `double` | число с дробной частью | `2.5` |
| `bool` | да или нет | `true`, `false` |

В коде дробное число пишут через точку, а `true` и `false` — маленькими буквами и без кавычек.

```compare csharp
string name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;
=== python
name = "A7"
energy = 80
water = 2.5
online = True
> `str` здесь называется `string`, `float` — `double`. Целое `int` ограничено примерно двумя миллиардами, а `true` пишется с маленькой буквы.
=== javascript
const name = "A7";
const energy = 80;
const water = 2.5;
const online = true;
> Одному `number` соответствуют два типа: `int` для целых и `double` для дробных. Тип нужно выбрать сразу.
=== typescript
const name: string = "A7";
const energy: number = 80;
const water: number = 2.5;
const online: boolean = true;
> Одному `number` соответствуют два типа: `int` для целых и `double` для дробных. `boolean` здесь `bool`.
=== java
String name = "A7";
int energy = 80;
double water = 2.5;
boolean online = true;
> Почти одно и то же: `string` пишут с маленькой буквы, а `boolean` короче — `bool`.
=== cpp
std::string name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;
> Типы те же. `string` встроен в язык, заголовок для него подключать не нужно.
=== c
const char *name = "A7";
int energy = 80;
double water = 2.5;
bool online = true;
> Числа те же. А `string` — настоящий тип, не указатель на символы: он знает свою длину, и строки можно соединять через `+`.
=== php
$name = "A7";
$energy = 80;
$water = 2.5;
$online = true;
> Дробный тип называется `double`. Со строками осторожно: `"80" + 5` в C# даёт текст `805`, а не число 85.
=== go
var name string = "A7"
var energy int = 80
var water float64 = 2.5
var online bool = true
> `float64` здесь называется `double`. Размер `int` в C# всегда 32 бита и от компьютера не зависит.
=== kotlin
val name: String = "A7"
val energy: Int = 80
val water: Double = 2.5
val online: Boolean = true
> Типы те же, но с маленькой буквы и перед именем. `Boolean` здесь `bool`.
=== swift
let name: String = "A7"
let energy: Int = 80
let water: Double = 2.5
let online: Bool = true
> Типы те же, но с маленькой буквы и перед именем. `int` в C# всегда 32 бита.
=== rust
let name: &str = "A7";
let energy: i32 = 80;
let water: f64 = 2.5;
let online: bool = true;
> `i32` здесь называется `int`, `f64` — `double`. Для текста достаточно одного типа `string`.
```

```pairs
Соедини значение с его типом.
"42" = string
42 = int
4.2 = double
false = bool
> Кавычки дают текст, точка — дробное число, а `true` и `false` пишутся без кавычек.
```

## Число 80 и текст "80"

`80` — число. `"80"` — две цифры, записанные как текст. Если один из соседей знака `+` здесь текстовый, C# соединяет значения в строку.

```csharp run
Console.WriteLine(80 + 5);
Console.WriteLine("80" + 5);
```

```text output
85
805
```

Во второй строке слева стоит текст, поэтому `+` не складывает, а приклеивает пятёрку справа.

```quiz cs-q-003
Какой тип выбрать для телефонного номера станции `0072`?
- [ ] `int`: там же цифры
- [x] `string`
- [ ] `double`
> `int` превратит номер в 72 и потеряет нули. Если с цифрами не нужно считать, это текст.
```

```predict cs-q-014
Что выведет программа?
---
string deck = "4";
int room = 2;
Console.WriteLine(deck + room);
= 42
> Слева стоит текст, поэтому `+` приклеивает двойку, а не прибавляет её.
```

## Сломай и почини

```csharp run broken
bool online = "true";
Console.WriteLine(online);
```

Кавычки сделали из ответа «да» обычный текст, а в `bool` текст не помещается. Как это исправить?

```work
Номер телефона — это текст
Хранят числом только то, с чем считают. Телефон, индекс и номер паспорта складывать никто не будет, зато у индекса `012345` число съест первый ноль. Поэтому их записывают в `string`.

Для денег в C# есть отдельный тип `decimal`: у `double` дробные копейки неточные. До него дойдём позже.
```

## Что запомнить

- Тип выбирают по смыслу: будешь считать, читать или отвечать «да/нет»?
- Кавычки всегда означают `string`, даже вокруг числа.
- На своём компьютере с русскими настройками ты увидишь `2,5` с запятой: вывод дробей зависит от языка системы. Здесь всегда точка.
