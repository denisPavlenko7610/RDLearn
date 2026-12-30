# Переменные и типы данных

Ты сохранишь значения под именами и узнаешь, что у каждого есть тип.

## Архив Горизонта

Карточка робота пришла строками: заряд `"80"` и запас `"20"` при сложении дают `8020`. Вера хочет понять почему.

## Имя для значения

```python run
name = "A7"
health = 90
active = True
print(name, health, active)
print(type(health).__name__)
```

```text output
A7 90 True
int
```

Тип объявлять не нужно: он есть у самого значения. `str` — текст, `int` — целое, `float` — дробное, `bool` — `True` или `False`.

```compare python
name = "A7"
health = 90
print(name, health)
=== javascript
const name = "A7";
let health = 90;
console.log(name, health);
> `const` и `let` не нужны: переменная появляется при первом присваивании.
=== typescript
const name: string = "A7";
let health: number = 90;
console.log(name, health);
> Подсказку типа можно написать и здесь: `health: int = 90`. Но сам Python её при запуске не проверяет.
=== java
String name = "A7";
int health = 90;
System.out.println(name + " " + health);
> Тип есть у значения, а не у имени: в `health` позже можно положить и текст. Пробел между значениями `print` ставит сам.
=== csharp
string name = "A7";
int health = 90;
Console.WriteLine($"{name} {health}");
> Тип есть у значения, а не у имени: в `health` позже можно положить и текст. Пробел между значениями `print` ставит сам.
=== cpp
std::string name = "A7";
int health = 90;
std::cout << name << " " << health << "\n";
> Тип есть у значения, а не у имени: в `health` позже можно положить и текст. Пробел и новую строку `print` добавляет сам.
=== c
const char *name = "A7";
int health = 90;
printf("%s %d\n", name, health);
> Тип есть у значения, а не у имени, поэтому и формат для `print` не нужен. Пробел и новую строку он добавляет сам.
=== php
$name = "A7";
$health = 90;
echo "$name $health\n";
> Переменные тоже без типа, но и без знака `$`. Пробел и новую строку `print` добавляет сам.
=== go
name := "A7"
health := 90
fmt.Println(name, health)
> Создание и изменение переменной пишутся одинаково, через `=`. Тип не закреплён: в `health` позже можно положить и текст.
=== kotlin
val name = "A7"
var health = 90
println("$name $health")
> `val` и `var` не нужны. Тип не закреплён: в `health` позже можно положить и текст.
=== swift
let name = "A7"
var health = 90
print(name, health)
> `let` и `var` не нужны. Тип не закреплён: в `health` позже можно положить и текст.
=== rust
let name = "A7";
let health = 90;
println!("{name} {health}");
> `let` и `mut` не нужны: любую переменную можно менять. Тип не закреплён: в `health` позже можно положить и текст.
```

## Текст и число

```python run
a = "80"
b = "20"
print(a + b)
print(int(a) + int(b))
```

```text output
8020
100
```

Для строк `+` склеивает. `int()` превращает текст в число. Если на входе `bool`, получатся `int(False) == 0` и `int(True) == 1`.

```quiz py-q-003
Что случится при `"5" + 1`?
- [x] Будет TypeError
- [ ] Получится 6
- [ ] Получится "51"
> Python не смешивает текст и число без явного преобразования.
```

```fill py-q-004
Сделай из текста число.
---
level = "7"
print([[int|str|bool]](level) + 1)
> `int` разбирает целое число из строки.
```

## Сломай и почини

Преврати `count` в число.

```python run crash
count = "3"
print(count + 1)
```

```work
Номер это текст
Телефон, индекс, артикул `007`: выглядят как числа, а хранят их строками. Превратишь в число, и нули впереди пропадут. Простой вопрос помогает выбрать: собираюсь ли я это складывать?
```

## Что запомнить

- Переменная — имя для значения.
- Тип есть у значения.
- `int("5")` и `str(5)` преобразуют явно.
