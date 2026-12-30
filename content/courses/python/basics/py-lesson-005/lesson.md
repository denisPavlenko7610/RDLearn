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

## Шесть вопросов

Каждый знак сравнения задаёт вопрос. Ответ — `True` или `False`, и пишутся они с большой буквы.

```pairs
Соедини знак с вопросом.
a > b = больше?
a <= b = не больше?
a == b = равны?
a != b = не равны?
> «Не больше» и «меньше или равно» — одно и то же.
```

```predict py-q-340
Что выведет программа?
---
level = 7
print(level >= 7, level > 7, level != 7)
= True False False
> Семь не меньше семи — правда. Остальное нет.
```

```python run broken
level = 3
ok = (level = 5)
print(ok)
```

Одиночное `=` даёт имя, а не спрашивает. Python это замечает и даже подсказывает поставить `==`.

```pairs
Соедини фразу с условием.
не меньше 18 = age >= 18
младше 18 = age < 18
старше 18 = age > 18
не больше 18 = age <= 18
> Главное в переводе — входит ли сама граница.
```

```bug
Скидка положена детям до 12 лет включительно, а двенадцатилетнему отказали. Где ошибка?
---
age = 12
discount = age < 12  <-
print(discount)
> «Включительно» — значит, граница входит: `age <= 12`.
```

Проверяй условие тремя числами: до границы, на ней и после.

```python run
for age in [17, 18, 19]:
    print(age, age >= 18)
```

```text output
17 False
18 True
19 True
```

## Цепочка сравнений

В Python можно писать как в учебнике математики: `0 <= x <= 100`. Обе границы проверятся сразу.

```python run
charge = 64
print(0 <= charge <= 100)
print(20 < charge < 50)
```

```text output
True
False
```

```predict py-q-341
Что выведет программа?
---
x = 10
print(1 < x < 10)
print(1 < x <= 10)
= False
= True
> Десять не меньше десяти. Во второй строке граница входит.
```

```fill py-q-342
Номер отсека бывает от 1 до 6. Что вставить?
---
bay = 6
print(1 <= bay [[<=|<|>=]] 6)
> Шестой отсек существует, поэтому граница входит.
```

```quiz py-q-343
Работает ли такая цепочка в C# или JavaScript?
- [x] Нет, там нужны два сравнения и `&&`
- [ ] Да, везде
- [ ] Только с целыми числами
> Это приятная особенность Python. Переходя на другой язык, о ней нужно помнить.
```

## Сравнить текст

Тексты сравнивают так же, буква за буквой. Регистр и пробелы важны.

```python run
answer = "Да"
print(answer == "Да")
print(answer == "да")
print(answer.lower() == "да")
print("арбуз" < "банан")
```

```text output
True
False
True
True
```

Знак `<` для текста значит «раньше по алфавиту».

```predict py-q-344
Что выведет программа?
---
print("10" < "9")
print(10 < 9)
= True
= False
> Тексты сравнивают по первому знаку: `1` раньше `9`. Числа — по величине.
```

```predict py-q-345
Что выведет программа?
---
print(5 == "5")
print(5 == 5.0)
= False
= True
> Текст и число не равны никогда. А целое и дробное сравнивают по величине.
```

```python run crash
print(5 < "7")
```

Равенство спросить можно, а больше или меньше — уже нет: число и текст не по чему упорядочить.

Слово `in` спрашивает, есть ли кусок внутри текста.

```python run
line = "робот A7 готов"
print("A7" in line)
print("авария" in line)
print("авария" not in line)
```

```text output
True
False
True
```

```quiz py-q-346
Как проверить, что в адресе есть знак `@`?
- [ ] `address == "@"`
- [ ] `address in "@"`
- [x] `"@" in address`
> Читается как фраза: «собака в адресе».
```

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

## Таблица ответов

`and` ждёт два «да». `or` хватает одного. `not` переворачивает.

```python run
print(True and True, True and False, False and False)
print(True or True, True or False, False or False)
print(not True, not False)
```

```text output
True False False
True True False
False True
```

```predict py-q-347
Что выведет программа?
---
charge = 40
alarm = False
print(charge > 30 and not alarm)
print(charge > 50 or alarm)
= True
= False
> Заряда хватает, тревоги нет — «да». Во второй строке неверны обе части.
```

В длинном условии сначала выполняется `not`, потом `and`, потом `or`. Если встретились `and` и `or`, ставь скобки.

```predict py-q-348
Что выведет программа?
---
vip = True
ticket = False
is_open = False
print(vip or ticket and is_open)
print((vip or ticket) and is_open)
= True
= False
> Без скобок сначала `ticket and is_open`. Со скобками закрытая дверь останавливает всех.
```

```pairs
Соедини условие с противоположным.
a > b = a <= b
a == b = a != b
x and y = not x or not y
x or y = not x and not y
> Под отрицанием `and` превращается в `or` и наоборот. Это правило де Моргана.
```

```bug
Условие всегда верно, какой бы день ни был. Где ошибка?
---
day = 3
weekend = day == 6 or 7  <-
print(bool(weekend))
> Справа от `or` стоит просто число 7, а оно считается «да». Нужно `day == 6 or day == 7`.
```

```python run
day = 7
print(day in (6, 7))
```

```text output
True
```

Когда вариантов несколько, `in` короче и ошибиться труднее.

## Вторая часть может не выполниться

Если ответ ясен уже по левой части, правую Python не читает. Это помогает защититься от ошибок.

```python run
robots = 0
print(robots != 0 and 100 / robots > 10)
```

```text output
False
```

Делить на ноль нельзя, но до деления не дошло: слева уже «нет».

```python run crash
robots = 0
print(100 / robots > 10 and robots != 0)
```

Порядок важен: сначала проверка, потом опасное действие.

```quiz py-q-349
Когда Python не посмотрит на правую часть `or`?
- [ ] Никогда
- [x] Когда левая уже верна
- [ ] Когда левая неверна
> Одного «да» для `or` достаточно.
```

У этого есть неожиданное следствие: `or` и `and` возвращают **само значение**, а не обязательно `True`.

```python run
name = ""
print(name or "без имени")
print("Вера" or "без имени")
```

```text output
без имени
Вера
```

Так задают запасное значение. Но ноль и пустой текст тоже считаются пустыми.

```predict py-q-350
Что выведет программа?
---
count = 0
print(count or 5)
= 5
> Ноль — это «пусто», поэтому взяли пятёрку. Если ноль — нормальный ответ, так писать нельзя.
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

## Равны или один и тот же

`==` сравнивает содержимое. Слово `is` спрашивает другое: это **один и тот же** объект? На каждый день оно нужно только для `None`.

```python run
a = [1, 2]
b = [1, 2]
print(a == b)
print(a is b)

pilot = None
print(pilot is None)
```

```text output
True
False
True
```

```quiz py-q-351
Как правильно проверить, что значения нет?
- [ ] `not value`
- [x] `value is None`
- [ ] `value == 0`
> `not value` сработает и на ноль, и на пустой текст, а это не «нет значения».
```

```predict py-q-352
Что выведет программа?
---
charge = 0
print(charge is None)
print(not charge)
= False
= True
> Заряд измерен, он равен нулю. Но «пустым» Python его считает.
```

## Правило для серверной

Три условия наконец записаны в одном месте. Каждому дадим имя, и строка станет читаться как правило на двери.

```python run
level = 3
has_key = True
alarm = False
hour = 14

work_time = 8 <= hour < 20
trusted = level >= 3 or has_key
can_enter = work_time and trusted and not alarm

print("рабочее время:", work_time)
print("есть допуск:", trusted)
print("вход:", can_enter)
```

```text output
рабочее время: True
есть допуск: True
вход: True
```

Поставь `hour = 20` и угадай ответ раньше, чем запустишь. Потом включи тревогу.

```predict py-q-353
Что выведет программа?
---
level = 1
has_key = True
alarm = True
print((level >= 3 or has_key) and not alarm)
= False
> Допуск есть, но тревога превращает всё в «нет».
```

```quiz py-q-354
Зачем промежуточные имена `work_time` и `trusted`?
- [ ] Без них условие не посчитается
- [ ] Так быстрее
- [x] Видно, какая часть правила не пустила
> Когда правило поменяется, исправишь одну короткую строку.
```

```pairs
Соедини правило с кодом.
от 9 до 18, конец не входит = 9 <= h < 18
не в эти часы = not 9 <= h < 18
чётное и больше десяти = n % 2 == 0 and n > 10
один из трёх цветов = c in ("red", "green", "blue")
> Каждое правило — одна строка, которую можно прочитать вслух.
```

## Что запомнить

- Сравнение даёт `True` или `False`. `=` даёт имя, `==` спрашивает.
- Границы проверяют цепочкой: `1 <= x <= 6`.
- `and` ждёт обе части, `or` хватает одной, `not` переворачивает. Вместе `and` и `or` пиши со скобками.
- `in` ищет внутри текста и среди вариантов.
- Опасное действие ставь справа от проверки.
- На отсутствие значения проверяют через `is None`.
