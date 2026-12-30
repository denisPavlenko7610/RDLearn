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

## Что запомнить

- `with` вызывает `__enter__` на входе и `__exit__` на выходе всегда.
- `finally` даёт ту же гарантию без менеджера.
- `contextlib.contextmanager` делает менеджер из генератора.
