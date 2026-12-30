# Логические операции

Одного вопроса часто мало: пропустить человека можно, если у него есть пропуск, а доступ не заблокирован. Соединим такие вопросы в одно правило.

## Архив Горизонта

Один ключ потеряли на ночной смене. Вера сверяет, у кого осталось право открыть шкаф.

## И, или, не

Три слова собирают условия вместе. `and` ждёт, чтобы верны были **обе** части. `or` хватает **одной**. `not` переворачивает ответ.

```python run
badge = True
escort = False
print(badge and escort)
print(badge or escort)
print(not escort)
```

```text output
False
True
True
```

```pairs
Соедини фразу с записью.
есть и пропуск, и сопровождающий = badge and escort
хотя бы что-то одно = badge or escort
пропуска нет = not badge
нет ни того, ни другого = not badge and not escort
> «Ни того, ни другого» — это два «нет» сразу, поэтому `and`.
```

```quiz py-q-103
Что вернёт True or False?
- [x] True
- [ ] False
- [ ] Возникнет ошибка
> Для or достаточно одной верной части.
```

```predict py-q-369
Что выведет программа?
---
print(True and False or True)
print(True and (False or True))
= True
= True
> Сначала `and` даёт «нет», потом `or True` превращает его в «да». Во второй строке скобки дают «да» и «да».
```

В речи «или» часто значит «одно из двух». Для `or` годятся и оба сразу.

```quiz py-q-370
Дверь открывает `badge or escort`. У человека есть и пропуск, и сопровождающий. Откроется?
- [x] Да
- [ ] Нет, нужно что-то одно
- [ ] Будет ошибка
> `or` говорит «нет», только когда неверны обе части.
```

```fill py-q-104
Выбери пропущенную часть.
---
print(online [[and|or]] unlocked)
> Два обязательных условия соединяются через and.
```

Теперь правило целиком: допуск есть, если есть пропуск или сопровождающий, и при этом нет запрета.

```python run
badge = True
escort = False
blocked = False
print((badge or escort) and not blocked)
```

```text output
True
```

```compare python
ready = online and not muted
=== javascript typescript java csharp c cpp rust
ready = online && !muted;
> Python использует and и not вместо знаков.
=== go kotlin swift
ready = online && !muted
> Python использует and и not вместо знаков.
=== php
$ready = $online && !$muted;
> Python использует and и not, а имена переменных пишутся без знака доллара.
```

## Перебрать все случаи

У каждого вопроса два ответа. Для двух вопросов это четыре случая, для трёх — восемь. Их выписывают в таблицу.

```python run
for badge in [True, False]:
    for blocked in [True, False]:
        print(badge, blocked, "→", badge and not blocked)
```

```text output
True True → False
True False → True
False True → False
False False → False
```

Пускаем только в одном случае из четырёх: пропуск есть, запрета нет.

```quiz py-q-371
Сколько случаев у правила из четырёх вопросов?
- [ ] 4
- [x] 16
- [ ] 8
> Каждый новый вопрос удваивает число случаев. Поэтому длинные условия так трудно проверять в уме.
```

```predict py-q-372
Что выведет программа?
---
a = False
b = False
print(not (a or b))
print(not a and not b)
= True
= True
> Обе строки говорят «ни то, ни другое».
```

```pairs
Соедини условие с равным ему.
not (a and b) = not a or not b
not (a or b) = not a and not b
not (x > 5) = x <= 5
not (not a) = a
> Раскрывая скобки после `not`, меняй `and` на `or` и обратно.
```

## Почему нужны скобки

Без скобок Python сначала выполняет `not`, потом `and`, потом `or`. Правило может значить не то, что ты хотел сказать.

```python run
badge = True
escort = False
blocked = True
print(badge or escort and not blocked)
```

```text output
True
```

Человек заблокирован, а дверь открылась. Запрет прицепился только к `escort`. Возьми `badge or escort` в скобки и запусти снова.

```walk
badge or escort and not blocked
badge or escort and False
badge or False
True
---
Условие целиком
> 1
Первым сработал not: not True
> 2
Потом and: False and False
> 3
Последним or: True or False
> 4
```

```order
В каком порядке Python вычислит `(a or b) and not c`?
1. выражение в скобках
2. not c
3. and
> Скобки поднимают `or` на первое место.
```

```bug
Скидку дают студентам и пенсионерам, но только по будням. В субботу студент её получил. Где ошибка?
---
student = True
senior = False
weekday = False
discount = student or senior and weekday  <-
print(discount)
> Будни проверили только у пенсионеров. Нужно `(student or senior) and weekday`.
```

## Много вариантов сразу

Частая ошибка — не повторить имя в каждой части.

```python run
color = "blue"
print(color == "red" or "green")
```

```text output
green
```

Справа от `or` стоит просто текст `"green"`, а непустой текст считается «да». Так условие верно для любого цвета.

```python run
color = "blue"
print(color == "red" or color == "green")
print(color in ("red", "green"))
```

```text output
False
False
```

Слово `in` проверяет, есть ли значение среди перечисленных. Коротко и без ловушек.

```fill py-q-373
Нужно проверить, выходной ли день. Что вставить?
---
day = 6
print(day [[in|==|or]] (6, 7))
> `==` сравнил бы число с парой чисел и всегда отвечал бы «нет».
```

```quiz py-q-374
Чем заменить `x != 1 and x != 2 and x != 3`?
- [ ] `x != (1, 2, 3)`
- [ ] `not x in 1, 2, 3`
- [x] `x not in (1, 2, 3)`
> Читается почти как фраза: «икс не среди этих».
```

А для «все» и «хотя бы один» есть функции `all` и `any`. Они принимают список ответов.

```python run
charges = [80, 15, 60]
print(all([charges[0] > 10, charges[1] > 10, charges[2] > 10]))
print(any(c < 20 for c in charges))
```

```text output
True
True
```

Последняя строка читается так: «меньше ли двадцати хоть один заряд `c` из списка». Такую запись подробно разберут уроки о коллекциях.

```predict py-q-375
Что выведет программа?
---
print(all([True, True, False]))
print(any([False, False, True]))
= False
= True
> Для `all` хватило одного «нет». Для `any` хватило одного «да».
```

## Остановиться вовремя

`and` и `or` читают слева направо и останавливаются, как только ответ ясен. Это называется **сокращённым вычислением**.

```python run
def check(name, answer):
    print("проверяю", name)
    return answer

print(check("пропуск", False) and check("запрет", True))
```

```text output
проверяю пропуск
False
```

До запрета дело не дошло: без пропуска ответ уже известен. Что такое `def`, расскажет урок про функции; здесь важно, что вторая строка не напечаталась.

```quiz py-q-376
Проверка пропуска мгновенная, а запрос в базу запретов долгий. Что поставить слева?
- [ ] Запрос в базу
- [ ] Без разницы
- [x] Проверку пропуска
> Дешёвую проверку ставят первой: часто до дорогой дело не дойдёт.
```

```python run crash
name = None
print(len(name) > 3 and name is not None)
```

```order
Собери безопасную проверку длины имени.
1. name is not None
2. and
3. len(name) > 3
> Сначала убедись, что имя есть, и только потом измеряй.
```

## Кто может открыть шкаф

Вера собирает правило по кусочкам. Каждому кусочку она даёт имя, поэтому решение можно прочитать вслух.

```python run
people = [
    ("Рен", True, False, False),
    ("Кай", True, True, True),
    ("Мира", False, True, False),
    ("Сэм", False, False, False),
]

for name, badge, escort, blocked in people:
    has_access = badge or escort
    can_open = has_access and not blocked
    print(name, "открывает" if can_open else "не может")
```

```text output
Рен открывает
Кай не может
Мира открывает
Сэм не может
```

```quiz py-q-377
Почему Кай не может, хотя у него и пропуск, и сопровождающий?
- [x] Стоит запрет, а он важнее
- [ ] Нельзя иметь и то, и другое
- [ ] Ошибка в коде
> `has_access` верно, но `not blocked` — «нет».
```

```bug
Ночью шкаф открывают только вдвоём. В какой строке правило записано неверно?
---
night = True
badge = True
escort = False
can_open = badge and (night or escort)  <-
print(can_open)
> Ночью нужен сопровождающий, а днём хватает пропуска: `badge and (not night or escort)`.
```

```predict py-q-378
Что выведет программа?
---
night = False
badge = True
escort = False
print(badge and (not night or escort))
= True
> Днём `not night` верно, и сопровождающий не нужен.
```

```work
Дай условию имя
`if age >= 18 and has_card and not blocked` читают трижды. А `can_enter = …` и потом `if can_enter:` читают один раз. На ревью просят об этом чаще всего. И отладчик сразу показывает, чему равно имя.
```

## Что запомнить

- `and` ждёт обе части, `or` хватает одной, `not` переворачивает.
- Порядок без скобок: `not`, `and`, `or`. Если рядом `and` и `or`, ставь скобки.
- Имя переменной повторяют в каждой части или пишут `x in (…)`.
- `all` отвечает «все ли», `any` — «есть ли хоть один».
- Слева ставь проверку, которая защищает правую.
