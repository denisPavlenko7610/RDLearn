# Операторы сравнения и тип bool

Ты запишешь правило «можно или нельзя» выражением.

## Архив Горизонта

Дверь в серверную открывают по трём условиям, и каждый помнит их по-своему. Вера просит записать правило кодом.

## Сравнение даёт True или False

```python run
level = 3
print(level >= 3)
print(level == 5)
print(level != 5)
```

```text output
True
False
True
```

`=` присваивает, `==` сравнивает.

## and, or, not

```python run
has_key = True
level = 2
alarm = False
print(has_key and level >= 3)
print(has_key or level >= 3)
print(not alarm)
```

```text output
False
True
True
```

`and` требует обе стороны, `or` — хотя бы одну.

```quiz py-q-009
Когда `a or b` даёт False?
- [x] Когда обе части False
- [ ] Когда хотя бы одна False
- [ ] Когда обе True
> `or` хватает одной истинной части.
```

```predict py-q-010
Что выведет программа?
---
x = 7
print(x > 5 and x < 10)
print(5 < x < 7)
= True
= False
> Python позволяет цепочки сравнений.
```

## Сломай и почини

В знаке сравнения перепутан порядок символов. Исправь его.

```python run broken
level = 3
print(level => 3)
```

```compare python
has_key = True
level = 3
alarm = False
can_open = has_key and level >= 3 and not alarm
print(can_open)
=== javascript
const hasKey = true, level = 3, alarm = false;
console.log(hasKey && level >= 3 && !alarm);
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== typescript
const hasKey: boolean = true;
const level: number = 3;
const alarm: boolean = false;
console.log(hasKey && level >= 3 && !alarm);
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== java
boolean hasKey = true, alarm = false;
int level = 3;
System.out.println(hasKey && level >= 3 && !alarm);
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== csharp
bool hasKey = true, alarm = false;
int level = 3;
Console.WriteLine(hasKey && level >= 3 && !alarm);
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== cpp
bool hasKey = true, alarm = false;
int level = 3;
std::cout << std::boolalpha << (hasKey && level >= 3 && !alarm) << '\n';
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== c
int has_key = 1, level = 3, alarm = 0;
puts(has_key && level >= 3 && !alarm ? "True" : "False");
> В C логические операторы здесь работают с целыми флагами. В Python пример использует `True` и `False` и слова `and`, `not`.
=== php
$hasKey = true; $level = 3; $alarm = false;
echo $hasKey && $level >= 3 && !$alarm ? "True\n" : "False\n";
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== go
hasKey, level, alarm := true, 3, false
fmt.Println(hasKey && level >= 3 && !alarm)
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== kotlin
val hasKey = true
val level = 3
val alarm = false
println(hasKey && level >= 3 && !alarm)
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== swift
let hasKey = true
let level = 3
let alarm = false
print(hasKey && level >= 3 && !alarm)
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
=== rust
let has_key = true;
let level = 3;
let alarm = false;
println!("{}", has_key && level >= 3 && !alarm);
> В Python вместо `&&` и `!` пишутся `and` и `not`. Вывод логического значения начинается с заглавной буквы: `True`.
```

```work
Одна буква, и доступ у всех
Правила доступа проверяют тестом, где перечислены все сочетания. Спутать `and` и `or` легко, а заметить трудно: для своих всё работает. Поэтому главным считают случай, когда должно прийти «нет».
```

## Что запомнить

- Сравнение даёт `True` или `False`.
- `and`, `or`, `not` соединяют условия.
- `>=`, а не `=>`.
