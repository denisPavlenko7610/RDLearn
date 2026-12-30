# Protocol и generics

Опишем, что должен уметь объект, и напишем контейнер, который подходит для любого типа.

## Архив Горизонта

Склад требует от хранилища метод `get`. Два новых хранилища называют его по-разному, и узнаётся это только ночью.

## Protocol — договор без наследования

```python run
from typing import Protocol

class Storage(Protocol):
    def get(self, key: str) -> str: ...

class Memory:
    def get(self, key: str) -> str:
        return key.upper()

def show(storage: Storage) -> None:
    print(storage.get("шлюз"))

show(Memory())
```

```text output
ШЛЮЗ
```

`Protocol` перечисляет методы, которые нужны функции. `Memory` не наследует `Storage`, но подходит: у него есть нужный метод. Это утиная типизация, которую теперь видит анализатор. Три точки на месте тела значат «здесь только описание».

```quiz py-q-217
Нужно ли классу наследовать Protocol, чтобы подходить под него?
- [x] Нет, достаточно нужных методов
- [ ] Да, иначе вызов упадёт
- [ ] Нужен декоратор на каждом методе
> Protocol проверяет форму объекта, а не родословную.
```

## Свой тип-параметр

```python run
from typing import Generic, TypeVar

T = TypeVar("T")

class Box(Generic[T]):
    def __init__(self) -> None:
        self.items: list[T] = []

    def add(self, item: T) -> None:
        self.items.append(item)

    def last(self) -> T:
        return self.items[-1]

numbers: Box[int] = Box()
numbers.add(5)
print(numbers.last() + 1)
```

```text output
6
```

`T` — тип, который выбирают при использовании. `Box[int]` хранит целые, `Box[str]` — строки, а код один. Такой класс называют обобщённым (generic). Начиная с Python 3.12 есть короткая запись `class Box[T]:`.

```pairs py-q-218
Соедини запись и смысл.
Protocol = какие методы нужны
TypeVar = тип выберут позже
Box[int] = коробка целых чисел
... в теле метода = только описание
> Всё это читает анализатор и не проверяет запуск.
```

```compare python
class Storage(Protocol):
    def get(self, key: str) -> str: ...
=== javascript typescript
interface Storage { get(key: string): string; }
> В TypeScript интерфейс тоже проверяется по форме.
=== java
interface Storage { String get(String key); }
> Класс обязан объявить implements.
=== csharp
interface IStorage { string Get(string key); }
> Реализацию указывают явно.
=== c cpp
template<class T>
concept Storage = requires(T s) { s.get(""); };
> Концепты C++20 тоже проверяют форму; в C — указатели на функции.
=== php
interface Storage { public function get(string $key): string; }
> Нужен implements.
=== go
type Storage interface { Get(key string) string }
> Тип подходит сам, как в Protocol.
=== kotlin
interface Storage { fun get(key: String): String }
> Реализацию объявляют явно.
=== swift
protocol Storage { func get(_ key: String) -> String }
> Соответствие объявляют в типе или расширении.
=== rust
trait Storage { fn get(&self, key: &str) -> String; }
> Трейт реализуют через impl.
```

## Найди ошибку

```python run crash
from typing import Protocol

class Storage(Protocol):
    def get(self, key: str) -> str: ...

class Old:
    def read(self, key):
        return key

print(Old().get("шлюз"))
```

У класса метод называется `read`, а нужен `get`. Анализатор сказал бы это до запуска. Переименуй метод.

```work
Договор без родства
Чужому классу не прикажешь наследоваться от твоего. С `Protocol` и не надо: есть метод `get`, значит, подходит. Так описывают хранилища и отправителей, а в тест передают простую подделку в пять строк.
```

## Что запомнить

- `Protocol` описывает нужные методы.
- Соответствие определяется формой объекта.
- `TypeVar` делает класс пригодным для разных типов.
