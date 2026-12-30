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

## Что запомнить

- `raise` сообщает о нарушении правила.
- Своё исключение — наследник `Exception`.
- `as error` даёт сообщение и данные ошибки.
