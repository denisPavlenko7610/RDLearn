# Mock и зависимости

Подменим часы и сеть, чтобы тест не зависел от времени и чужого сервера.

## Архив Горизонта

Тест ночного режима проходил только ночью. Днём его просто отключали.

## Передавай зависимость снаружи

```python run
def mode(now):
    return "ночь" if now() < 6 else "день"

assert mode(lambda: 3) == "ночь"
assert mode(lambda: 14) == "день"
print("оба режима проверены")
```

```text output
оба режима проверены
```

Зависимость — то, что код берёт извне: часы, сеть, случайные числа. Если передавать её параметром, в тесте легко подставить свою. Функция `mode` не знает, настоящие у неё часы или нет.

```walk
def mode(now):
    return "ночь" if now() < 6 else "день"
mode(lambda: 3)
mode(lambda: datetime.now().hour)
---
Функция просит не время, а **способ его узнать**
> 1-2
Тест даёт свои часы: всегда три
> 3
Настоящая программа даёт настоящие
> 4
```

```python run crash
from datetime import datetime

def mode():
    return "ночь" if datetime.now().hour < 6 else "день"

assert mode() == "день"
assert mode() == "ночь"
```

Такой тест обязательно упадёт: сейчас либо день, либо ночь. Поэтому его и «отключали».

```pairs
Соедини помеху с тем, что передать вместо неё.
текущее время = функция, которая вернёт нужный час
сеть = функция с готовым ответом
случайное число = random.Random(7) с постоянным началом
отправка письма = список, куда складываются письма
> Всё, что меняется само, приходит снаружи.
```

```python run
def roll_loot(rng):
    return "редкий" if rng() < 0.1 else "обычный"

assert roll_loot(lambda: 0.05) == "редкий"
assert roll_loot(lambda: 0.1) == "обычный"
print("редкость проверена без везения")
```

```text output
редкость проверена без везения
```

```quiz py-q-845
Как сделать, чтобы обычный вызов остался коротким?
- [x] Дать параметру значение по умолчанию: `def mode(now=current_hour)`
- [ ] Убрать параметр
- [ ] Использовать `global`
> В программе пишут `mode()`, в тесте — `mode(lambda: 3)`.
```

## Mock запоминает вызовы

```python run
from unittest.mock import Mock

send = Mock(return_value="принято")

def alarm(send, level):
    if level > 8:
        return send(f"тревога {level}")
    return "тихо"

print(alarm(send, 9))
print(alarm(send, 2))
send.assert_called_once_with("тревога 9")
print(send.call_count)
```

```text output
принято
тихо
1
```

`Mock` из стандартной библиотеки — подставной объект. Он возвращает то, что ему задали, и помнит, как его вызывали. `assert_called_once_with` проверяет, что вызов был ровно один и с такими аргументами.

```quiz py-q-229
Что проверяет assert_called_once_with?
- [x] Один вызов с именно этими аргументами
- [ ] Что функция вернула None
- [ ] Что сеть доступна
> Mock хранит историю вызовов.
```

```order py-q-230
Расставь шаги теста с подменой.
1. создать подставную зависимость
2. передать её в проверяемый код
3. вызвать код
4. проверить результат и вызовы
> Настоящая сеть в таком тесте не участвует.
```

```predict py-q-846
Что выведет программа?
---
from unittest.mock import Mock

send = Mock()
send("раз", urgent=True)
send("два")
print(send.call_count)
print(send.call_args_list[0].args, send.call_args_list[0].kwargs)
print(send.call_args.args)
= 2
= ('раз',) {'urgent': True}
= ('два',)
> `call_args_list` помнит все вызовы, `call_args` — последний.
```

Подмена умеет и ломаться по заказу: `side_effect` бросит ошибку или выдаст ответы по очереди.

```python run
from unittest.mock import Mock

def read(sensor):
    for _ in range(3):
        try:
            return sensor()
        except ConnectionError:
            continue
    return None

flaky = Mock(side_effect=[ConnectionError, ConnectionError, 21])
print(read(flaky), flaky.call_count)

dead = Mock(side_effect=ConnectionError)
print(read(dead), dead.call_count)
```

```text output
21 3
None 3
```

```quiz py-q-847
Как ещё проверить, что повтор работает, не подменяя датчик?
- [ ] Выдернуть провод
- [x] Почти никак: настоящий датчик не ломается по команде
- [ ] Подождать поломки
> Ради редких случаев подмены и нужны.
```

```fill py-q-848
Тревогу отправлять не должны. Какую проверку вставить?
---
from unittest.mock import Mock
send = Mock()
level = 2
if level > 8:
    send("тревога")
send.[[assert_not_called|assert_called_once|reset_mock]]()
print("тихо")
> «Ничего не случилось» — тоже поведение, и его проверяют.
```

## Найди ошибку

```python run crash
from unittest.mock import Mock

send = Mock()
send("раз")
send("два")
send.assert_called_once_with("два")
```

Вызовов было два, а проверка ждёт ровно один и падает. Последний вызов проверяют через `assert_called_with`.

```work
Тест, который проверяет сам себя
Подменили всё вокруг, проверили, что подмена вызвана, и тест зелёный при любой ошибке. Поэтому подделку ставят только на границе: время, сеть, деньги. И дают ей `autospec=True`, чтобы опечатка в имени метода не прошла.
```

## Подменить то, что внутри

Бывает, что зависимость спрятана в чужом коде и параметра нет. Тогда её подменяют на время через `patch`.

```python run
import random
from unittest.mock import patch

def dice():
    return random.randint(1, 6) + random.randint(1, 6)

with patch("random.randint", return_value=6):
    print(dice())

with patch("random.randint", side_effect=[1, 4]):
    print(dice())

print(1 <= random.randint(1, 6) <= 6)
```

```text output
12
5
True
```

После блока всё вернулось на место.

```quiz py-q-849
Функция импортировала имя так: `from random import randint`. Что подменять?
- [x] Имя в том модуле, где его используют: `"station.randint"`
- [ ] `"random.randint"`
- [ ] Файл random.py
> Подмена меняет имя, а не саму функцию. Нужно то имя, которым пользуется код.
```

В pytest для того же есть готовая подготовка `monkeypatch`.

```fastapi run
import os

def panel():
    return os.environ.get("STATION_PANEL", "не задан")

def test_panel_from_settings(monkeypatch):
    monkeypatch.setenv("STATION_PANEL", "panel-2")
    assert panel() == "panel-2"

def test_panel_missing(monkeypatch):
    monkeypatch.delenv("STATION_PANEL", raising=False)
    assert panel() == "не задан"
```

```text output
..                                                                       [100%]
2 passed
```

## Подмена, которая врёт

`Mock` соглашается на всё: на любой метод и любые аргументы. Опечатку он не заметит.

```predict py-q-850
Что выведет программа?
---
from unittest.mock import Mock

radio = Mock()
radio.sned("готов")
print(radio.send.called, radio.sned.called)
= False True
> Метода `sned` у радио нет, а подмена приняла его без вопросов. Тест зелёный, программа сломана.
```

```python run crash
from unittest.mock import create_autospec

class Radio:
    def send(self, text): ...

radio = create_autospec(Radio)
radio.sned("готов")
```

`create_autospec` копирует настоящий класс и спорит, если метода нет или аргументы не те.

```pairs
Соедини вид подмены с тем, что она умеет.
функция lambda = вернуть готовый ответ
свой маленький класс = вести себя как настоящий, но в памяти
Mock = ещё и запомнить вызовы
create_autospec = не принять того, чего нет у настоящего
> Начинай с первого. `Mock` бери, когда важен сам факт вызова.
```

```bug
Тест проходит всегда, что бы ни делала `alarm`. Почему?
---
from unittest.mock import Mock
def test_alarm():
    alarm = Mock(return_value="тревога")  <-
    assert alarm(9) == "тревога"
> Подменили то, что проверяют. Тест сверяет подмену с самой собой.
```

```quiz py-q-851
Тест проверяет порядок пяти внутренних вызовов. Чем это плохо?
- [ ] Ничем
- [ ] Он медленный
- [x] Любая переделка внутри сломает тест, хотя поведение прежнее
> Проверяй результат. Вызовы проверяй на границе: письмо ушло, деньги списаны.
```

## Ночной режим днём

```python run
from datetime import datetime
from unittest.mock import Mock

def night_watch(sensors, now, send):
    """Ночью предупредить о каждом открытом шлюзе, днём молчать."""
    if 6 <= now().hour < 22:
        return 0
    opened = [name for name, is_open in sensors.items() if is_open]
    for name in opened:
        send(f"{now():%H:%M} открыт {name}")
    return len(opened)

gates = {"G1": False, "G4": True, "G7": True}

def at(hour, minute=0):
    return lambda: datetime(2032, 6, 4, hour, minute)

send = Mock()
assert night_watch(gates, at(23, 15), send) == 2
print([call.args[0] for call in send.call_args_list])

send = Mock()
assert night_watch(gates, at(14), send) == 0
send.assert_not_called()

for hour, expected in [(5, 2), (6, 0), (21, 0), (22, 2)]:
    assert night_watch(gates, at(hour), Mock()) == expected, hour
print("границы ночи проверены")
```

```text output
['23:15 открыт G4', '23:15 открыт G7']
границы ночи проверены
```

```quiz py-q-852
Который был час, когда прошёл этот тест?
- [ ] Полночь
- [ ] Полдень
- [x] Неважно: время ему дали мы
> Теперь отключать его днём незачем.
```

## Что запомнить

- Время, сеть, случайность и отправку передавай параметром.
- Простая функция — лучшая подмена. `Mock` помнит вызовы, `side_effect` бросает ошибки и выдаёт ответы по очереди.
- `patch` подменяет имя там, где им пользуются, и возвращает обратно.
- `create_autospec` не примет несуществующий метод.
- Не подменяй то, что проверяешь.
