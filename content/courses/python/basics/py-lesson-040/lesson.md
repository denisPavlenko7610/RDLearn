# logging

Заведём журнал с уровнями важности и не запишем в него секреты.

## Архив Горизонта

В скрипте восемьдесят вызовов `print`, и тревога тонет между ними. Один из них ещё и печатал пароль от пульта.

## Уровни вместо print

```python run
import logging
import sys

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s",
                    stream=sys.stdout, force=True)
log = logging.getLogger("station")

log.debug("подробности для разработчика")
log.info("смена началась")
log.warning("заряд %s%%", 15)
log.error("шлюз не отвечает")
```

```text output
INFO смена началась
WARNING заряд 15%
ERROR шлюз не отвечает
```

`logging` — стандартный модуль для журнала. У сообщения есть уровень: DEBUG, INFO, WARNING, ERROR, CRITICAL по возрастанию важности. Настройка `level=logging.INFO` отбрасывает всё, что ниже, поэтому строки DEBUG нет.

`basicConfig` настраивает вывод: уровень, вид строки и куда писать. `force=True` заменяет прежнюю настройку. `getLogger("station")` даёт журнал с именем, по которому видно, откуда запись.

```quiz py-q-201
Установлен уровень WARNING. Какие сообщения попадут в журнал?
- [x] WARNING, ERROR и CRITICAL
- [ ] Только WARNING
- [ ] DEBUG, INFO и WARNING
> Уровень задаёт нижнюю границу важности.
```

```pairs
Соедини уровень с тем, когда его берут.
DEBUG = подробности, нужны при поиске ошибки
INFO = обычное событие: смена началась
WARNING = странно, но работаем дальше
ERROR = одно действие не получилось
CRITICAL = программа не может продолжать
> Спроси себя: кого и когда должна разбудить эта строка?
```

```predict py-q-678
Что выведет программа?
---
import logging
import sys

logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(message)s",
                    stream=sys.stdout, force=True)
log = logging.getLogger("station")
log.info("обход")
log.warning("темно")
log.error("дверь")
= WARNING темно
= ERROR дверь
> Граница WARNING пропускает себя и всё, что выше. INFO ниже.
```

```quiz py-q-679
Ночью всё сломалось, а строк DEBUG в журнале нет. Нужно ли менять код?
- [ ] Да, дописать `print`
- [ ] Да, заменить все `debug` на `error`
- [x] Нет, достаточно опустить уровень в настройке
> Подробности остаются в коде и молчат, пока не понадобятся.
```

Почему в `log.warning("заряд %s%%", 15)` значение идёт отдельно, а не f-строкой? Текст соберётся, только если запись и правда нужна.

```python run
import logging
import sys

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s",
                    stream=sys.stdout, force=True)
log = logging.getLogger("station")

name, charge = "A7", 15
log.info("робот %s: заряд %d%%", name, charge)
log.debug("робот %s: заряд %d%%", name, charge)
```

```text output
INFO робот A7: заряд 15%
```

```fill py-q-680
Нужно записать, что датчик ответил странным числом, но работа продолжается. Что вставить?
---
import logging
log = logging.getLogger("station")
log.[[warning|critical|debug]]("датчик %s ответил %s", "T4", 999)
> Не ошибка, но человеку стоит взглянуть.
```

```predict py-q-681
Что выведет программа?
---
import logging

log = logging.getLogger("station")
log.info("не видно")
print(log.name, logging.getLevelName(logging.WARNING), logging.INFO < logging.ERROR)
= station WARNING True
> Без настройки показываются только WARNING и выше. Уровни — обычные числа, их можно сравнивать.
```

## Ошибки в журнале

```python run
import logging
import sys

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s",
                    stream=sys.stdout, force=True)
log = logging.getLogger("station")

try:
    1 / 0
except ZeroDivisionError:
    log.error("расчёт не выполнен")
```

```text output
ERROR расчёт не выполнен
```

Внутри `except` можно вызвать `log.exception(...)`: он запишет сообщение уровня ERROR и весь traceback. Так причина не потеряется.

```quiz py-q-682
Чем `log.exception("расчёт не выполнен")` лучше `log.error(str(error))`?
- [x] В журнале останется место ошибки и весь путь к ней
- [ ] Он короче
- [ ] Он исправит ошибку
> Одного текста «division by zero» утром не хватит, чтобы найти строку.
```

```bug
В журнале две одинаковые записи об одной ошибке. Какую убрать?
---
def load(name):
    try:
        return read(name)
    except OSError:
        log.exception("не прочитал %s", name)  <-
        raise

try:
    load("shift.json")
except OSError:
    log.exception("смена не загружена")
> Пишет тот, кто **решает**, что делать с ошибкой. Кто пробрасывает её дальше, молчит.
```

## Секреты не пишут

```python run
def mask(token):
    return token[:2] + "***"

print("ключ принят:", mask("abcd1234"))
```

```text output
ключ принят: ab***
```

Пароли, токены и ключи доступа в журнал не пишут: журнал читают многие и хранят долго. Если нужно отличить один ключ от другого, оставляют пару первых символов. Короткий секрет скрывают целиком.

```pairs py-q-202
Соедини событие и уровень.
отладочные значения = DEBUG
смена началась = INFO
заряд на исходе = WARNING
шлюз не отвечает = ERROR
> Уровень показывает, насколько срочно это читать.
```

```compare python
log.warning("заряд %s", value)
=== javascript typescript
console.warn("заряд", value);
> Уровни есть у console, для файлов берут библиотеку.
=== java
log.warning("заряд " + value);
> Есть java.util.logging и библиотеки SLF4J.
=== csharp
logger.LogWarning("заряд {Value}", value);
> ILogger записывает значение как отдельное поле.
=== c cpp
std::clog << "WARNING заряд " << value << '\n';
> Стандартного журнала с уровнями нет; в C пишут в stderr.
=== php
error_log("WARNING заряд $value");
> Уровни дают библиотеки по PSR-3.
=== go
slog.Warn("заряд", "value", value)
> log/slog есть в стандартной библиотеке.
=== kotlin
logger.warning("заряд $value")
> Используют те же библиотеки, что и в Java.
=== swift
logger.warning("заряд \(value)")
> Logger из модуля os.
=== rust
warn!("заряд {value}");
> Макросы берут из крейта log или tracing.
```

## Найди ошибку

```python run
import logging
import sys

logging.basicConfig(level=logging.ERROR, format="%(levelname)s %(message)s",
                    stream=sys.stdout, force=True)
logging.warning("перегрев")
print("проверено")
```

```text output
проверено
```

Предупреждение пропало: уровень `ERROR` выше `WARNING`. Опусти границу до `logging.WARNING`.

```work
Журнал читает машина
На сервере журнал складывают строками JSON, чтобы искать по полям: «все ошибки этого заказа». Номер заказа пишут в каждую строку. И уровень решает, будить ли человека: `ERROR` будит, `WARNING` ждёт утра.
```

## Время, имя и место

Строка журнала полезна, когда видно, **когда** и **кто** её написал. Вид задаёт `format`.

```python run
import logging
import sys

logging.basicConfig(level=logging.INFO, stream=sys.stdout, force=True,
                    format="%(name)-14s %(levelname)-8s %(message)s")

logging.getLogger("station.gate").info("шлюз открыт")
logging.getLogger("station.power").warning("заряд падает")
```

```text output
station.gate   INFO     шлюз открыт
station.power  WARNING  заряд падает
```

```pairs
Соедини знак с тем, что он подставит.
%(asctime)s = дата и время
%(name)s = имя журнала
%(levelname)s = уровень
%(message)s = сам текст
%(lineno)d = номер строки кода
> Полный вид обычно такой: `%(asctime)s %(levelname)s %(name)s %(message)s`.
```

В каждом файле заводят свой журнал одной и той же строкой.

```python
import logging

log = logging.getLogger(__name__)
```

`__name__` — имя модуля. По нему сразу видно, из какого файла пришла запись.

## Семья журналов

Точка в имени делает журналы родственниками. Настройка старшего действует на младших.

```python run
import logging
import sys

logging.basicConfig(level=logging.INFO, stream=sys.stdout, force=True,
                    format="%(name)s: %(message)s")

logging.getLogger("station").setLevel(logging.WARNING)
logging.getLogger("station.gate").info("этого не видно")
logging.getLogger("station.gate").warning("дверь заклинило")
logging.getLogger("weather").info("ветер 5 м/с")
```

```text output
station.gate: дверь заклинило
weather: ветер 5 м/с
```

```quiz py-q-683
Чужая библиотека засыпала журнал сообщениями INFO. Что сделать?
- [ ] Удалить библиотеку
- [ ] Отключить весь журнал
- [x] Поднять уровень её журналу: `logging.getLogger("имя").setLevel(logging.WARNING)`
> Своё останется подробным, чужое замолчит.
```

## В файл и на экран

Куда писать, решают **обработчики**. Их может быть несколько, и у каждого своя граница.

```python run
import logging
import sys
from pathlib import Path

log = logging.getLogger("night")
log.setLevel(logging.DEBUG)
log.propagate = False

screen = logging.StreamHandler(sys.stdout)
screen.setLevel(logging.WARNING)

file = logging.FileHandler("night.log", encoding="utf-8")
file.setFormatter(logging.Formatter("%(levelname)s %(message)s"))

log.addHandler(screen)
log.addHandler(file)

log.debug("замер 1: 21")
log.warning("замер 2: 48")
file.close()

print("--- файл ---")
print(Path("night.log").read_text(encoding="utf-8"), end="")
```

```text output
замер 2: 48
--- файл ---
DEBUG замер 1: 21
WARNING замер 2: 48
```

На экран попала только тревога, а в файле есть всё.

```quiz py-q-684
Зачем `propagate = False`?
- [x] Чтобы запись не ушла ещё и старшему журналу и не повторилась
- [ ] Чтобы файл создался
- [ ] Чтобы работало быстрее
> Двойные строки в журнале почти всегда из-за этого.
```

```quiz py-q-685
Журнал пишут месяцами. Как не занять весь диск?
- [ ] Писать только CRITICAL
- [x] `RotatingFileHandler`: начинает новый файл и хранит несколько прошлых
- [ ] Удалять руками
> Он лежит в `logging.handlers`. На серверах старые журналы часто убирает сама система.
```

## Тревога больше не тонет

Настроим журнал станции: смена, замеры, тревоги и никакого пароля.

```python run
import logging
import sys

logging.basicConfig(level=logging.INFO, stream=sys.stdout, force=True,
                    format="%(levelname)-7s %(name)s: %(message)s")
log = logging.getLogger("station.heat")

SECRETS = {"password", "token"}

def safe(settings):
    return {k: "***" if k in SECRETS else v for k, v in settings.items()}

def watch(readings, limit):
    log.info("проверяю %d замеров", len(readings))
    for name, raw in readings:
        try:
            value = int(raw)
        except ValueError:
            log.error("датчик %s: не число %r", name, raw)
            continue
        log.debug("датчик %s: %d", name, value)
        if value > limit:
            log.warning("датчик %s: %d при пределе %d", name, value, limit)

log.info("пульт подключён: %s", safe({"host": "panel-2", "password": "wave77"}))
watch([("T1", "21"), ("T2", "48"), ("T3", "сбой")], limit=40)
```

```text output
INFO    station.heat: пульт подключён: {'host': 'panel-2', 'password': '***'}
INFO    station.heat: проверяю 3 замеров
WARNING station.heat: датчик T2: 48 при пределе 40
ERROR   station.heat: датчик T3: не число 'сбой'
```

```quiz py-q-686
Чего здесь не видно и почему?
- [x] Обычных замеров: они уровня DEBUG
- [ ] Тревоги
- [ ] Ошибок
> Нормальное молчит, странное говорит. Поэтому тревога и заметна.
```

```order
Расставь по важности, от тихого к громкому.
1. log.debug("замер 21")
2. log.info("обход закончен")
3. log.warning("заряд 15%")
4. log.error("шлюз не отвечает")
5. log.critical("нет питания")
> Чем громче уровень, тем реже он должен звучать.
```

## Что запомнить

- `log = logging.getLogger(__name__)` в каждом файле, `basicConfig` — один раз при запуске.
- Значения передавай отдельно: `log.info("робот %s", name)`.
- Обработчики решают, куда писать: экран, файл, и у каждого своя граница.
- Ошибку пишет тот, кто решает, что с ней делать.
