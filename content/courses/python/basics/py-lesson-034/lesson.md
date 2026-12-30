# Контекстные менеджеры

Сделаем так, чтобы ресурс освобождался всегда, даже когда внутри случилась ошибка.

## Архив Горизонта

Шлюз открылся, скрипт упал на следующей строке, и закрывать дверь стало некому. Вера чинила это с фонариком.

## with закрывает за тебя

```python run
class Gate:
    def __enter__(self):
        print("открыт")
        return self

    def __exit__(self, exc_type, exc, traceback):
        print("закрыт")
        return False

with Gate():
    print("проход")
```

```text output
открыт
проход
закрыт
```

Объект после `with` называют **контекстным менеджером**. `__enter__` выполняется на входе в блок, его результат можно назвать через `as`. `__exit__` выполняется на выходе всегда: после обычного конца, после `return` и после ошибки.

Три параметра `__exit__` описывают ошибку: её тип, сам объект и место. Без ошибки все три равны `None`. Если вернуть `True`, ошибка будет проглочена, поэтому обычно возвращают `False`.

Так работают файлы: `with open(...) as file` сам закрывает файл.

```quiz py-q-188
Внутри with возникла ошибка. Выполнится ли __exit__?
- [x] Да, и он получит сведения об ошибке
- [ ] Нет, программа остановится сразу
- [ ] Только если в блоке есть return
> Освобождение ресурса не зависит от того, как закончился блок.
```

```walk
with Gate():
    raise ValueError("сбой")
print("дальше")
---
Вызван `__enter__`: открыт
> 1
Внутри случилась ошибка
> 2
Всё равно вызван `__exit__`: закрыт
> 1
Он вернул `False`, поэтому ошибка пошла дальше, и третья строка не выполнится
> 3
```

```python run crash
class Gate:
    def __enter__(self):
        print("открыт")

    def __exit__(self, exc_type, exc, traceback):
        print("закрыт, причина:", exc)
        return False

with Gate():
    raise ValueError("насос")
```

Дверь закрылась **до** того, как программа упала.

```predict py-q-624
Что выведет программа?
---
class Gate:
    def __enter__(self):
        print("вход")

    def __exit__(self, *details):
        print("выход")

def go():
    with Gate():
        return "ответ"

print(go())
= вход
= выход
= ответ
> `return` тоже не проскочит мимо `__exit__`. Три параметра можно собрать звёздочкой, если они не нужны.
```

```predict py-q-625
Что выведет программа?
---
class Lamp:
    def __enter__(self):
        return "свет"

    def __exit__(self, *details):
        pass

with Lamp() as x:
    print(x)
= свет
> После `as` оказывается то, что вернул `__enter__`, а не сам менеджер. Поэтому `__enter__` часто возвращает `self`.
```

```pairs
Соедини менеджер из жизни с тем, что он обещает.
open(path) = закрыть файл
TemporaryDirectory() = удалить папку
lock в потоках = отпустить замок
соединение с базой = сохранить или отменить изменения
> Общее у них одно: что начали, то закончат.
```

## То же через try и finally

```python run
lock = []
try:
    lock.append("занят")
    print("работаю", lock)
finally:
    lock.clear()
    print("освобождён", lock)
```

```text output
работаю ['занят']
освобождён []
```

`try` отмечает код, за которым нужно проследить, а блок `finally` выполняется после него в любом случае. `with` — это та же гарантия, записанная один раз внутри менеджера.

## Менеджер из функции

```python run
from contextlib import contextmanager

@contextmanager
def lamp(name):
    print(name, "включена")
    try:
        yield name
    finally:
        print(name, "выключена")

with lamp("L1") as current:
    print("светит", current)
```

```text output
L1 включена
светит L1
L1 выключена
```

Код до `yield` играет роль `__enter__`, значение после `yield` уходит в `as`, а код в `finally` заменяет `__exit__`.

```order py-q-189
Расставь, что происходит с менеджером.
1. вызывается __enter__
2. выполняется тело блока with
3. вызывается __exit__
4. выполняется код после блока
> Выход из блока всегда проходит через __exit__.
```

```compare python
with open(path) as file:
    use(file)
=== javascript typescript
const file = await open(path);
try { use(file); } finally { await file.close(); }
> Здесь освобождение обычно пишут в finally.
=== java
try (var file = Files.newBufferedReader(path)) {
    use(file);
}
> try с ресурсами сам вызывает close.
=== csharp
using var file = File.OpenText(path);
Use(file);
> using вызывает Dispose при выходе из области.
=== c cpp
std::ifstream file(path);
use(file);
> Деструктор закрывает файл сам (RAII). В C вызывают fclose вручную.
=== php
$file = fopen($path, "r");
try { use($file); } finally { fclose($file); }
> Отдельной конструкции нет, используют finally.
=== go
file, err := os.Open(path)
if err != nil { return err }
defer file.Close()
> defer выполняет вызов при выходе из функции, а не из блока.
=== kotlin
File(path).bufferedReader().use { use(it) }
> Функция use закрывает ресурс после блока.
=== swift
let file = try FileHandle(forReadingFrom: url)
defer { try? file.close() }
> defer выполняется при выходе из области.
=== rust
let file = std::fs::File::open(path)?;
use_file(&file);
> Ресурс закрывается, когда переменная выходит из области.
```

## Найди ошибку

```python run crash
class Gate:
    def __enter__(self):
        return self

with Gate():
    print("проход")
```

У менеджера нет `__exit__`, и `with` отказывается с ним работать. Добавь метод с тремя параметрами помимо `self`.

```work
Не только файлы
`with` закрывает соединение с базой, замок, временную папку, сеанс браузера. Правило короткое: если у чего-то есть `close`, ищи форму с `with`. Утечки соединений на сервере чаще всего рождаются там, где её забыли.
```

## Несколько менеджеров сразу

Через запятую можно открыть несколько. Закроются они в обратном порядке.

```python run
from contextlib import contextmanager

@contextmanager
def door(name):
    print("+", name)
    try:
        yield
    finally:
        print("-", name)

with door("внешняя"), door("внутренняя"):
    print("  внутри шлюза")
```

```text output
+ внешняя
+ внутренняя
  внутри шлюза
- внутренняя
- внешняя
```

```quiz py-q-626
Почему сначала закрылась внутренняя?
- [ ] По алфавиту
- [ ] Случайно
- [x] Она открылась последней и могла зависеть от внешней
> Как матрёшка: собираем изнутри.
```

```python run
from pathlib import Path

Path("in.txt").write_text("вода\nгаз\n", encoding="utf-8")

with (
    open("in.txt", encoding="utf-8") as source,
    open("out.txt", "w", encoding="utf-8") as target,
):
    for line in source:
        target.write(line.upper())

print(Path("out.txt").read_text(encoding="utf-8"), end="")
```

```text output
ВОДА
ГАЗ
```

## Забыли finally

В менеджере из функции без `try` и `finally` уборка не сработает при ошибке.

```python run
from contextlib import contextmanager

@contextmanager
def lamp():
    print("включена")
    yield
    print("выключена")

try:
    with lamp():
        raise ValueError("сбой")
except ValueError:
    print("лампа осталась гореть")
```

```text output
включена
лампа осталась гореть
```

```bug
Замок не освобождается, если внутри ошибка. Куда добавить защиту?
---
from contextlib import contextmanager
@contextmanager
def locked(lock):
    lock.append("занят")
    yield  <-
    lock.clear()
> `yield` нужно обернуть: `try: yield`, а уборку перенести в `finally`.
```

```quiz py-q-627
Что писать до `try`, а что внутри?
- [x] До `try` — захват, внутри — `yield`
- [ ] Всё внутрь
- [ ] Всё до
> Если захват не удался, освобождать нечего.
```

## Готовое в contextlib

```python run
from contextlib import suppress
from pathlib import Path

with suppress(FileNotFoundError):
    Path("нет.txt").unlink()
print("идём дальше")
```

```text output
идём дальше
```

`suppress` проглатывает названную ошибку. Подходит, когда отсутствие — нормальный случай.

```python run
import io
from contextlib import redirect_stdout

buffer = io.StringIO()
with redirect_stdout(buffer):
    print("это не на экран")
print("поймали:", buffer.getvalue().strip())
```

```text output
поймали: это не на экран
```

```quiz py-q-628
Чем опасен `suppress(Exception)`?
- [ ] Ничем
- [x] Спрячет и настоящие ошибки, в том числе опечатки
- [ ] Работает медленно
> Называй один конкретный вид.
```

## Временная перемена

Менеджер умеет не только открывать. Он может **временно поменять** настройку и вернуть её назад.

```python run
from contextlib import contextmanager

settings = {"volume": 7, "mode": "day"}

@contextmanager
def temporary(settings, **changes):
    before = dict(settings)
    settings.update(changes)
    try:
        yield settings
    finally:
        settings.clear()
        settings.update(before)

with temporary(settings, volume=1, mode="night"):
    print(settings)
print(settings)
```

```text output
{'volume': 1, 'mode': 'night'}
{'volume': 7, 'mode': 'day'}
```

```quiz py-q-629
Почему сохранили `dict(settings)`, а не просто `settings`?
- [ ] Для красоты
- [x] Нужна копия: иначе `before` — тот же самый словарь
- [ ] `settings` нельзя присвоить
> Возвращать было бы нечего: «прежние» настройки изменились бы вместе с нынешними.
```

```fill py-q-630
Настройку нужно вернуть при любом исходе. Что вставить?
---
from contextlib import contextmanager
@contextmanager
def night(state):
    state["mode"] = "night"
    try:
        yield
    [[finally|except|else]]:
        state["mode"] = "day"
state = {}
with night(state):
    pass
print(state)
> `finally` сработает и после ошибки, и без неё.
```

## Шлюз, который закроется сам

```python run
class Airlock:
    def __init__(self, name, journal):
        self.name = name
        self.journal = journal
        self.is_open = False

    def __enter__(self):
        self.is_open = True
        self.journal.append(f"{self.name}: открыт")
        return self

    def __exit__(self, exc_type, exc, traceback):
        self.is_open = False
        reason = "обычный выход" if exc is None else f"авария: {exc}"
        self.journal.append(f"{self.name}: закрыт, {reason}")
        return False

journal = []
gate = Airlock("G4", journal)

with gate:
    journal.append("  проход бригады")

try:
    with gate as current:
        journal.append(f"  открыт сейчас: {current.is_open}")
        raise RuntimeError("скачок давления")
except RuntimeError:
    journal.append("смену предупредили")

print("\n".join(journal))
print("открыт:", gate.is_open)
```

```text output
G4: открыт
  проход бригады
G4: закрыт, обычный выход
G4: открыт
  открыт сейчас: True
G4: закрыт, авария: скачок давления
смену предупредили
открыт: False
```

```quiz py-q-631
Что изменится, если `__exit__` вернёт `True`?
- [x] Аварию никто снаружи не увидит, и смену не предупредят
- [ ] Шлюз не закроется
- [ ] Ничего
> Запись «смену предупредили» не появится. Поэтому глушить ошибки — редкий и осознанный выбор.
```

## Что запомнить

- `__exit__` вызовется и после `return`, и после ошибки. `return True` из него прячет ошибку.
- После `as` стоит то, что вернул `__enter__`.
- В менеджере из функции `yield` оборачивают в `try` и `finally`.
- Несколько менеджеров пишут через запятую, закрываются они в обратном порядке.
- `suppress(Вид)` глушит одну ожидаемую ошибку.
