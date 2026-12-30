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

```walk
class Storage(Protocol):
    def get(self, key: str) -> str: ...
class Memory:
    def get(self, key: str) -> str:
        return key.upper()
def show(storage: Storage) -> None:
    print(storage.get("шлюз"))
show(Memory())
---
Договор: «мне нужен объект с методом `get`»
> 1-2
Обычный класс, который о договоре не слышал
> 3-5
Функция просит не класс, а договор
> 6-7
Анализатор сверяет методы: имя, параметры, ответ. Подходит
> 8
```

```quiz py-q-745
Чем `Protocol` отличается от `ABC`?
- [ ] Он проверяется при запуске
- [ ] Ничем
- [x] Не нужно наследоваться: достаточно иметь нужный метод
> `ABC` удобен для своих классов, `Protocol` — для чужих: в них наследование не впишешь.
```

```python run
from typing import Protocol

class Named(Protocol):
    name: str

class Robot:
    def __init__(self, name):
        self.name = name

class Dock:
    name = "причал 3"

def badge(thing: Named) -> str:
    return f"[{thing.name}]"

print(badge(Robot("A7")), badge(Dock()))
```

```text output
[A7] [причал 3]
```

Договор может просить и атрибут. Робот и причал не родственники, но имя есть у обоих.

```quiz py-q-746
Функция вызывает у параметра только `send`. Что написать в договоре?
- [ ] Ничего
- [x] Один метод `send`
- [ ] Все методы класса
> Чем меньше просишь, тем больше объектов подойдёт. И заглушку для теста написать легче.
```

```pairs
Соедини готовый договор с тем, что он требует.
Iterable[int] = можно пройти циклом
Sized = работает len
Callable[[], str] = можно вызвать
Hashable = годится в ключи словаря
> Они лежат в `collections.abc`. Свой пишут, когда подходящего нет.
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

Сегодня то же самое пишут короче: тип-параметр ставят в квадратных скобках сразу после имени.

```python run
class Box[T]:
    def __init__(self) -> None:
        self.items: list[T] = []

    def add(self, item: T) -> None:
        self.items.append(item)

    def last(self) -> T:
        return self.items[-1]

words = Box[str]()
words.add("насос")
print(words.last().upper())
```

```text output
НАСОС
```

```walk
words = Box[str]()
words.add("насос")
words.add(5)
words.last().upper()
---
Для этой коробки T — это `str`
> 1
Строка подходит
> 2
Здесь анализатор возразит: ждали строку. Python промолчит
> 3
Последний элемент — строка, поэтому `upper` известен
> 4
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

## Функция для любого типа

Функция берёт первый элемент. Какой у неё тип ответа? Такой же, как у элементов списка. Это и записывает `T`.

```python run
def first[T](items: list[T], default: T) -> T:
    return items[0] if items else default

print(first([3, 5], 0) + 1)
print(first([], "пусто").upper())
```

```text output
4
ПУСТО
```

```quiz py-q-747
Чем это лучше, чем `-> object` или `-> Any`?
- [ ] Короче
- [x] Анализатор знает: из списка чисел вернётся число
- [ ] Быстрее
> С `object` у ответа не осталось бы ни одного метода, а с `Any` пропала бы проверка.
```

```predict py-q-748
Что выведет программа?
---
def swap[A, B](pair: tuple[A, B]) -> tuple[B, A]:
    return pair[1], pair[0]

print(swap(("A7", 80)))
= (80, 'A7')
> Типов может быть два. В подписи видно, что они меняются местами.
```

```fill py-q-749
Функция возвращает элемент того же типа, что и в списке. Что вставить?
---
import random
def pick[T](items: list[T]) -> [[T|object|list]]:
    return random.choice(items)
print(pick([7]))
> Один элемент — это `T`, а не список.
```

## Ограничить тип

Иногда подойдёт не любой тип, а только тот, что умеет нужное. Договор ставят прямо в скобки.

```python run
from typing import Protocol

class HasCharge(Protocol):
    charge: int

class Robot:
    def __init__(self, name: str, charge: int):
        self.name = name
        self.charge = charge

def weakest[T: HasCharge](items: list[T]) -> T:
    return min(items, key=lambda item: item.charge)

print(weakest([Robot("A7", 80), Robot("B2", 15)]).name)
```

```text output
B2
```

```quiz py-q-750
Почему здесь `T: HasCharge`, а не просто `HasCharge`?
- [x] Чтобы на выходе остался `Robot` вместе с его `name`
- [ ] Для скорости
- [ ] Это одно и то же
> С простым договором анализатор забыл бы про имя: в договоре есть только заряд.
```

```quiz py-q-751
Когда свои обобщённые классы не нужны?
- [ ] Когда тип один
- [x] Когда хватает `list[int]` и `dict[str, Robot]`
- [ ] Всегда нужны
> Обобщают то, чем пользуются с разными типами. Иначе это лишняя сложность.
```

## Проверить при запуске

`Protocol` — для анализатора. Если нужно спросить во время работы, договор помечают.

```python run
from typing import Protocol, runtime_checkable

@runtime_checkable
class Closable(Protocol):
    def close(self) -> None: ...

class Gate:
    def close(self):
        print("закрыто")

for thing in [Gate(), "дверь"]:
    if isinstance(thing, Closable):
        thing.close()
    else:
        print("закрывать нечего:", thing)
```

```text output
закрыто
закрывать нечего: дверь
```

```predict py-q-752
Что выведет программа?
---
from typing import Protocol, runtime_checkable

@runtime_checkable
class Closable(Protocol):
    def close(self) -> None: ...

class Fake:
    close = "не метод"

print(isinstance(Fake(), Closable))
= True
> Во время работы проверяется только имя: атрибут `close` есть. Поэтому на такую проверку сильно не полагайся.
```

## Два хранилища склада

Договоримся о `get` и `put`. Старое хранилище с чужими именами обернём, а не перепишем.

```python run
from typing import Protocol

class Storage(Protocol):
    def get(self, key: str) -> str | None: ...
    def put(self, key: str, value: str) -> None: ...

class Memory:
    def __init__(self) -> None:
        self._data: dict[str, str] = {}

    def get(self, key: str) -> str | None:
        return self._data.get(key)

    def put(self, key: str, value: str) -> None:
        self._data[key] = value

class OldTape:
    def __init__(self) -> None:
        self.lines: list[str] = []

    def write_line(self, text: str) -> None:
        self.lines.append(text)

class TapeStorage:
    """Старая лента, которая умеет разговаривать по-новому."""
    def __init__(self, tape: OldTape) -> None:
        self.tape = tape

    def get(self, key: str) -> str | None:
        for line in reversed(self.tape.lines):
            name, _, value = line.partition("=")
            if name == key:
                return value
        return None

    def put(self, key: str, value: str) -> None:
        self.tape.write_line(f"{key}={value}")

def move(key: str, source: Storage, target: Storage) -> None:
    value = source.get(key)
    if value is not None:
        target.put(key, value)

tape = TapeStorage(OldTape())
tape.put("шлюз", "закрыт")
tape.put("шлюз", "открыт")

memory = Memory()
move("шлюз", tape, memory)
print(memory.get("шлюз"), memory.get("насос"))
```

```text output
открыт None
```

```quiz py-q-753
Почему несовпадение имён теперь не доживёт до ночи?
- [ ] Имена исправятся сами
- [x] Анализатор сверит оба хранилища с договором, как только их передадут в `move`
- [ ] Python проверит при импорте
> А обёртку, которая переводит чужие имена на свои, называют адаптером.
```

## Что запомнить

- `Protocol` просит умение, а не родство. Проси только то, чем пользуешься.
- `class Box[T]` и `def first[T]` работают с любым типом и помнят, с каким.
- `T: HasCharge` ограничивает тип, но не теряет его.
- Чужой класс с другими именами оберни адаптером.
