# raise и свои исключения

Сами остановим программу там, где данные нарушают правила, и назовём причину своими словами.

## Архив Горизонта

Кто-то списал со склада минус двадцать фильтров. Склад послушно прибавил их обратно.

## raise

```python run
def set_price(price):
    if price < 0:
        raise ValueError(f"цена не может быть {price}")
    return price

try:
    set_price(-5)
except ValueError as error:
    print(error)
```

```text output
цена не может быть -5
```

`raise` сам вызывает исключение. Функция не притворяется, что всё в порядке, а сообщает вызвавшему коду. `as error` даёт доступ к объекту исключения и его сообщению.

```quiz py-q-194
Чем raise лучше, чем return -1 при неверных данных?
- [x] Ошибку нельзя молча принять за обычный результат
- [ ] Программа работает быстрее
- [ ] except писать не нужно
> Число -1 легко перепутать с настоящим значением.
```

```walk
def set_price(price):
    if price < 0:
        raise ValueError("минус")
    return price
def load(row):
    return set_price(row["price"])
try:
    load({"price": -5})
except ValueError:
    print("строка пропущена")
---
Вызвали `load`, а он — `set_price`
> 8, 6
Условие нарушено: `raise` прерывает функцию
> 2-3
`load` ошибку не ловит и тоже прерывается
> 6
Поймали там, где знают, что делать
> 9-10
```

```predict py-q-651
Что выведет программа?
---
def check(age):
    if age < 0:
        raise ValueError("возраст")
    print("проверен")
    return age

check(5)
try:
    check(-1)
except ValueError as error:
    print("ошибка:", error)
= проверен
= ошибка: возраст
> Во втором вызове до печати не дошло: `raise` закончил функцию сразу.
```

```pairs
Соедини нарушение с готовым видом ошибки.
количество меньше нуля = ValueError
вместо числа пришёл список = TypeError
нет товара с таким именем = KeyError
шлюз уже открыт, а его открывают снова = RuntimeError
> Подходит готовый вид — бери его. Свой нужен, когда ошибку будут ловить отдельно.
```

```quiz py-q-652
Какое сообщение поможет больше?
- [ ] `ошибка!!!`
- [x] `количество -20 у товара «фильтр», а должно быть не меньше 0`
- [ ] `неверные данные`
> Назови, что пришло, где и что ожидалось.
```

```python run crash
def write_off(stock, count):
    if count <= 0:
        raise ValueError(f"списать можно от 1, а пришло {count}")
    return stock - count

print(write_off(50, 20))
print(write_off(50, -20))
```

```bug
Проверка есть, а минус всё равно проходит. Где ошибка?
---
def write_off(stock, count):
    if count <= 0:
        ValueError("нужно от 1")  <-
    return stock - count
print(write_off(50, -20))
> Ошибку создали, но не вызвали. Перед ней нужно `raise`.
```

## Свой вид ошибки

```python run
class NotEnoughError(Exception):
    def __init__(self, need, have):
        super().__init__(f"нужно {need}, есть {have}")
        self.need = need
        self.have = have

def take(have, need):
    if need > have:
        raise NotEnoughError(need, have)
    return have - need

try:
    take(2, 5)
except NotEnoughError as error:
    print(error)
    print(error.need - error.have)
```

```text output
нужно 5, есть 2
3
```

Своё исключение — это класс-наследник `Exception`. Его можно ловить отдельно от чужих ошибок, и в нём можно хранить данные: здесь видно, сколько не хватило.

```predict py-q-195
Что напечатает код?
---
class StockError(Exception):
    pass

try:
    raise StockError("пусто")
except Exception as error:
    print(type(error).__name__, error)
= StockError пусто
> except ловит и наследников названного класса.
```

```compare python
raise ValueError("нет")
=== javascript typescript
throw new Error("нет");
> Вместо raise пишут throw.
=== java
throw new IllegalArgumentException("нет");
> Часть исключений компилятор требует объявить или поймать.
=== csharp
throw new ArgumentException("нет");
> throw и наследники Exception.
=== c cpp
throw std::invalid_argument("нет");
> В C возвращают код ошибки.
=== php
throw new InvalidArgumentException("нет");
> throw и свои классы от Exception.
=== go
return errors.New("нет")
> Ошибку возвращают, а panic оставляют для поломок программы.
=== kotlin
throw IllegalArgumentException("нет")
> Есть сокращение require(условие).
=== swift
throw StockError.empty
> Функцию, которая бросает, помечают throws.
=== rust
return Err("нет".to_string());
> Ошибку возвращают внутри Result.
```

```quiz py-q-653
Класс `StockError(Exception): pass` пустой. Есть ли в нём смысл?
- [ ] Нет, нужны поля
- [ ] Нет, это ошибка
- [x] Да: его можно ловить отдельно от чужих ошибок
> Имя вида само по себе сообщает, что случилось.
```

## Найди ошибку

```python run crash
def set_count(count):
    if count < 0:
        raise "отрицательное количество"

set_count(-1)
```

`raise` принимает только исключения, а не строку: получается `TypeError`. Напиши `raise ValueError("отрицательное количество")`.

```work
Одна семья ошибок
У библиотеки есть общий предок, например `requests.RequestException`, а от него всё остальное. Кому важны подробности, ловит точную. Кому нет, ловит предка. Свои проекты устроены так же: `ShopError` и пять наследников.
```

## Семья ошибок

Программе удобно завести одного общего предка. Тогда снаружи можно поймать или одну причину, или все сразу.

```python run
class StockError(Exception):
    """Любая ошибка склада."""

class NotEnough(StockError):
    pass

class UnknownItem(StockError):
    pass

stock = {"фильтр": 3}

def take(name, count):
    if name not in stock:
        raise UnknownItem(name)
    if stock[name] < count:
        raise NotEnough(f"{name}: есть {stock[name]}")
    stock[name] -= count

for order in [("фильтр", 2), ("лампа", 1), ("фильтр", 5)]:
    try:
        take(*order)
        print("выдано", order)
    except NotEnough as error:
        print("заказать ещё:", error)
    except StockError as error:
        print("склад:", type(error).__name__, error)
```

```text output
выдано ('фильтр', 2)
склад: UnknownItem лампа
заказать ещё: фильтр: есть 1
```

```diagram
Exception

StockError

NotEnough
UnknownItem

---
StockError => Exception
NotEnough => StockError
UnknownItem => StockError
> `except StockError` поймает всю нижнюю строку и не тронет чужие ошибки.
```

```predict py-q-654
Что выведет программа?
---
class StockError(Exception): pass
class NotEnough(StockError): pass

try:
    raise NotEnough("пусто")
except StockError as error:
    print(type(error).__name__, isinstance(error, Exception))
= NotEnough True
> Поймали по предку, но сам объект остался прежнего вида.
```

```order
Расставь блоки так, чтобы сработал самый точный.
1. try:
2.     take("лампа", 1)
3. except NotEnough:
4.     order_more()
5. except StockError:
6.     show_warning()
> От точного к общему.
```

## Проверить до того, как менять

Если ошибка случится на полпути, данные останутся испорченными. Сначала **все** проверки, потом изменения.

```python run
stock = {"фильтр": 3, "лампа": 1}

def take_all(order):
    for name, count in order.items():
        if stock.get(name, 0) < count:
            raise ValueError(f"не хватает: {name}")
    for name, count in order.items():
        stock[name] -= count

try:
    take_all({"фильтр": 2, "лампа": 5})
except ValueError as error:
    print(error)
print(stock)
```

```text output
не хватает: лампа
{'фильтр': 3, 'лампа': 1}
```

```quiz py-q-655
Что было бы с одним общим циклом?
- [ ] Лампы ушли бы в минус
- [x] Фильтры списались бы, а на лампах всё бы упало
- [ ] Ничего, то же самое
> «Всё или ничего» — правило любого склада и любой оплаты.
```

## Ошибка или ответ

Не всякое «нет» — исключение. Если отсутствие нормально, верни `None` или пустой список.

```pairs
Соедини ситуацию с тем, как о ней сообщить.
поиск по имени ничего не нашёл = вернуть None или []
обязательного поля нет в настройках = вызвать ошибку
дверь закрыта? = вернуть True или False
списывают больше, чем есть = тоже ошибка
> Спроси себя: может ли вызвавший спокойно продолжать?
```

```fill py-q-656
Нужно пропустить ту же ошибку дальше после записи. Что вставить?
---
def save(data, log):
    try:
        return data["id"]
    except KeyError:
        log.append("нет id")
        [[raise|return|pass]]
> `raise` без аргумента отправляет дальше ту же самую ошибку.
```

```quiz py-q-657
Функция может вернуть число или строку «ошибка». Чем это плохо?
- [x] Вызвавший забудет проверить и начнёт считать со строкой
- [ ] Строки занимают место
- [ ] Так нельзя
> Исключение забыть нельзя: оно остановит программу само.
```

## Склад не прибавляет минус

```python run
class StockError(Exception):
    pass

class NotEnough(StockError):
    def __init__(self, name, need, have):
        super().__init__(f"{name}: нужно {need}, есть {have}")
        self.missing = need - have

class Stock:
    def __init__(self, items):
        self._items = dict(items)

    def write_off(self, name, count):
        if name not in self._items:
            raise StockError(f"не знаю товара «{name}»")
        if not isinstance(count, int) or count < 1:
            raise StockError(f"{name}: списать можно от 1, а пришло {count!r}")
        have = self._items[name]
        if have < count:
            raise NotEnough(name, count, have)
        self._items[name] = have - count
        return self._items[name]

stock = Stock({"фильтр": 50, "лампа": 2})
for name, count in [("фильтр", 20), ("фильтр", -20), ("лампа", 5), ("насос", 1)]:
    try:
        print("осталось", stock.write_off(name, count))
    except NotEnough as error:
        print(error, "→ докупить", error.missing)
    except StockError as error:
        print("отказ:", error)
```

```text output
осталось 30
отказ: фильтр: списать можно от 1, а пришло -20
лампа: нужно 5, есть 2 → докупить 3
отказ: не знаю товара «насос»
```

```quiz py-q-658
Зачем `NotEnough` хранит `missing`, если всё есть в тексте?
- [ ] Для красоты
- [ ] Так требует `Exception`
- [x] Программе нужно число, а разбирать текст ненадёжно
> Текст — человеку, поля — программе.
```

## Что запомнить

- Сообщение называет, что пришло и чего ждали.
- Общий предок для своих ошибок позволяет ловить их одной строкой.
- Сначала все проверки, потом изменения.
- Обычное «не нашлось» — это `None`, а не исключение.
