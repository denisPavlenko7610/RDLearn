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

## Что запомнить

- У сообщений есть уровни, настройка задаёт нижнюю границу.
- `log.exception` сохраняет traceback.
- Секреты в журнал не попадают.
