# Функции высшего порядка

Как отсортировать карточки не по алфавиту, а по длине, цене или дате возврата? Нужно объяснить программе **правило**. Правило в Python — тоже функция, и её можно передать, как число или строку.

## Архив Горизонта

Иона смотрит на одну полку двумя способами: по времени возврата и по номеру карточки.

## Функция — тоже значение

Имя функции без скобок — это сама функция. Её можно положить в другое имя, в список, в словарь.

```python run
def length(text):
    return len(text)

measure = length
print(measure("болт"))
print([f("Рен") for f in [len, str.upper, str.lower]])
```

```text output
4
[3, 'РЕН', 'рен']
```

```pairs
Что получится?
length = сама функция
length("аб") = число 2
print(length) = адрес функции в памяти
> Скобки означают «вызови прямо сейчас».
```

Словарь с функциями заменяет длинную цепочку `if`.

```python run
def add(a, b):
    return a + b

def multiply(a, b):
    return a * b

actions = {"+": add, "*": multiply}
print(actions["+"](3, 4), actions["*"](3, 4))
```

```text output
7 12
```

## Правило для сортировки

`sorted` умеет спросить правило: параметр `key` ждёт функцию. Её вызовут для каждого элемента, а сравнивать будут ответы.

```python run
def length(text):
    return len(text)

print(sorted(["bbb", "a", "cc"], key=length))
```

```text output
['a', 'cc', 'bbb']
```

```quiz py-q-149
Что передаётся в key=length?
- [x] Сама функция
- [ ] Число после вызова
- [ ] Отсортированный список
> Имя без круглых скобок ссылается на функцию.
```

```walk
sorted(["bbb", "a", "cc"], key=length)
length("bbb")
length("a")
length("cc")
["a", "cc", "bbb"]
---
Передали функцию, сама она ещё не вызвана
> 1
`sorted` вызывает её для каждого: 3, 1, 2
> 2-4
Расставил элементы по этим числам. Сами слова не изменились
> 5
```

```fill py-q-150
Выбери пропущенную часть.
---
print(sorted(["aa", "b"], key=[[len|str]]))
> Имя без круглых скобок ссылается на функцию.
```

```python run crash
def length(text):
    return len(text)

print(sorted(["bbb", "a"], key=length()))
```

Скобки вызвали функцию сразу, ещё и без аргумента. В `key` кладут имя без скобок.

```predict py-q-516
Что выведет программа?
---
words = ["Рен", "вера", "Кай"]
print(sorted(words))
print(sorted(words, key=str.lower))
= ['Кай', 'Рен', 'вера']
= ['вера', 'Кай', 'Рен']
> Для Python большие буквы идут раньше маленьких. С `key=str.lower` сравнивают строчные копии, поэтому порядок человеческий.
```

```predict py-q-517
Что выведет программа?
---
print(max(["кот", "слон", "ёж"], key=len))
print(min([-5, 2, -1], key=abs))
= слон
= -1
> `max` и `min` тоже принимают `key`. По модулю самое маленькое число −1.
```

## Короткая функция lambda

Ради одного правила писать `def` скучно. **lambda** создаёт функцию без имени прямо на месте: параметры, двоеточие, результат.

```python run
cards = [("Вера", 80), ("Рен", 15), ("Кай", 55)]
print(sorted(cards, key=lambda card: card[1]))
print(sorted(cards, key=lambda card: card[1], reverse=True))
```

```text output
[('Рен', 15), ('Кай', 55), ('Вера', 80)]
[('Вера', 80), ('Кай', 55), ('Рен', 15)]
```

```compare python
result = sorted(items, key=len)
=== javascript typescript
const result = [...items].sort((a, b) => a.length - b.length);
> Компаратор получает пару строк, а key в Python получает одну.
=== java
var result = items.stream().sorted(java.util.Comparator.comparingInt(String::length)).toList();
> comparingInt строит компаратор по ключу, как key.
=== csharp
var result = items.OrderBy(s => s.Length).ToList();
> OrderBy принимает функцию ключа.
=== c cpp
// C: стандартный qsort вызывает функцию сравнения
qsort(items, count, sizeof(items[0]), compare);
> qsort сортирует массив на месте и ожидает функцию сравнения.
=== php
$result = $items;
usort($result, fn($a, $b) => strlen($a) <=> strlen($b));
> usort меняет массив и принимает функцию сравнения.
=== go
result := append([]string{}, items...)
sort.SliceStable(result, func(i, j int) bool { return len(result[i]) < len(result[j]) })
> Функция сравнивает элементы по индексам.
=== kotlin
val result = items.sortedBy { it.length }
> sortedBy принимает функцию ключа.
=== swift
let result = items.sorted { $0.count < $1.count }
> sorted принимает функцию сравнения пары, а не ключ.
=== rust
let mut result = items.clone();
result.sort_by_key(|item| item.chars().count());
> sort_by_key сортирует копию на месте по переданному ключу.
```

```predict py-q-518
Что выведет программа?
---
robots = [{"id": "A7", "charge": 80}, {"id": "B2", "charge": 15}]
print(max(robots, key=lambda r: r["charge"])["id"])
= A7
> Нашли словарь с наибольшим зарядом и взяли из него `id`.
```

```fill py-q-519
Нужно отсортировать пары по имени, оно стоит первым. Что вставить?
---
pairs = [("Рен", 3), ("Вера", 1)]
print(sorted(pairs, key=lambda p: [[p[0]|p[1]|p.name]]))
> Нулевой элемент кортежа — имя.
```

```quiz py-q-520
Когда вместо `lambda` лучше `def`?
- [ ] Когда правило про числа
- [ ] Никогда
- [x] Когда правило длиннее одного выражения или нужно в двух местах
> У функции есть имя, и оно объясняет правило. У `lambda` имени нет.
```

## Два правила сразу

Ключ может вернуть кортеж. Тогда сравнивают первое, а при равенстве — второе.

```python run
cards = [("Рен", 3), ("Вера", 1), ("Аня", 3)]
print(sorted(cards, key=lambda c: (c[1], c[0])))
print(sorted(cards, key=lambda c: (-c[1], c[0])))
```

```text output
[('Вера', 1), ('Аня', 3), ('Рен', 3)]
[('Аня', 3), ('Рен', 3), ('Вера', 1)]
```

Минус перед числом разворачивает порядок только для него: сначала большие числа, а имена по алфавиту.

```predict py-q-521
Что выведет программа?
---
items = [("b", 2), ("a", 2), ("c", 1)]
print([n for n, k in sorted(items, key=lambda x: (x[1], x[0]))])
= ['c', 'a', 'b']
> Сначала единица, потом двойки по алфавиту.
```

```quiz py-q-522
У двух карточек одинаковый ключ. В каком порядке они окажутся?
- [ ] В случайном
- [ ] По алфавиту
- [x] В том же, в каком стояли до сортировки
> Такую сортировку называют **устойчивой**. Поэтому можно сортировать дважды: сначала по второму правилу, потом по главному.
```

## Передать правило отбора

Свои функции тоже могут принимать правило. Обход пишется один раз, а условия приходят снаружи. Функцию, которая отвечает `True` или `False`, называют **предикатом**.

```python run
def select(items, rule):
    return [item for item in items if rule(item)]

charges = [80, 15, 55]
print(select(charges, lambda c: c > 50))
print(select(charges, lambda c: c < 20))
```

```text output
[80, 55]
[15]
```

В Python есть и готовые `filter` и `map`. Они встретятся в чужом коде, но включение обычно читается легче.

```python run
charges = [80, 15, 55]
print(list(filter(lambda c: c > 50, charges)))
print(list(map(lambda c: c * 2, charges)))
print([c * 2 for c in charges])
```

```text output
[80, 55]
[160, 30, 110]
[160, 30, 110]
```

```quiz py-q-523
Почему вокруг `map` стоит `list`?
- [ ] Для скорости
- [x] `map` отдаёт элементы по одному, а `list` собирает их
- [ ] Иначе ошибка
> Это ленивый проход, как `range`.
```

```predict py-q-524
Что выведет программа?
---
def apply_twice(f, x):
    return f(f(x))

print(apply_twice(lambda n: n + 3, 10))
print(apply_twice(str.title, "иона"))
= 16
= Иона
> 10 + 3 + 3. Во второй раз `title` ничего не изменил.
```

```bug
Функция должна проверить все элементы правилом, а отвечает «да» на всё подряд. Где ошибка?
---
def every(items, rule):
    for item in items:
        if not rule:  <-
            return False
    return True
> Правило не вызвали: `rule` без скобок всегда считается «да». Нужно `rule(item)`.
```

## Полка Ионы

Иона хочет две раскладки одной полки: сначала просроченные по дате, потом та же полка по номеру.

```python run
cards = [
    {"id": 104, "title": "Приливы", "due": "2032-06-14"},
    {"id": 98, "title": "Маяки", "due": "2032-06-02"},
    {"id": 121, "title": "Насосы", "due": "2032-06-14"},
]

def show(title, rows):
    print(title)
    for row in rows:
        print(f"  {row['due']}  {row['id']:>4}  {row['title']}")

show("По возврату", sorted(cards, key=lambda c: (c["due"], c["id"])))
show("По номеру", sorted(cards, key=lambda c: c["id"]))
```

```text output
По возврату
  2032-06-02    98  Маяки
  2032-06-14   104  Приливы
  2032-06-14   121  Насосы
По номеру
  2032-06-02    98  Маяки
  2032-06-14   104  Приливы
  2032-06-14   121  Насосы
```

```quiz py-q-525
Почему даты в виде строк отсортировались верно?
- [ ] `sorted` узнаёт даты
- [ ] Повезло
- [x] В записи год-месяц-день порядок строк совпадает с порядком дат
> С записью «14.06.2032» так бы не вышло.
```

```order
Собери выбор трёх самых заряженных роботов.
1. top = sorted(
2.     robots,
3.     key=lambda r: r["charge"],
4.     reverse=True,
5. )[:3]
> Отсортировали по убыванию и взяли первые три.
```

```work
key встретишь каждый день
`max(orders, key=lambda o: o.total)`, `sorted(users, key=...)`: так пишут постоянно. А вот `map` и `filter` в современном коде уступили включениям. Для «сортировать по полю» есть готовое: `operator.attrgetter("total")`.
```

## Что запомнить

- Имя без скобок — сама функция, со скобками — её вызов.
- `key=` принимает функцию, которая превращает элемент в значение для сравнения. Работает в `sorted`, `max`, `min`.
- `lambda x: выражение` — короткая функция без имени.
- Ключ-кортеж задаёт несколько правил, минус разворачивает число.
- Свои функции тоже могут принимать правило: обход один, условий много.
