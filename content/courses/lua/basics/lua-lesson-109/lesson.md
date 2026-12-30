# Журналирование

Пишем в журнал так, чтобы его можно было читать программой.

## Архив Горизонта

В журнале было «что-то с насосом», «насос!!», «Pump err».

```lua run
local function entry(level, event, value)
    return string.format("level=%s event=%s value=%d", level, event, value)
end

print(entry("warn", "pressure_high", 9))
```

```text output
level=warn event=pressure_high value=9
```

Одинаковый вид строки `ключ=значение` позволяет искать и считать записи. Имя события — постоянное слово, а не фраза.

```quiz lua-q-186
Зачем постоянное имя события?
- [x] Чтобы искать и считать записи
- [ ] Чтобы строка была короче
- [ ] Чтобы нельзя было прочитать
> Свободный текст каждый пишет по-своему.
```

## Уровни

```lua run
local rank = {debug = 1, info = 2, warn = 3, error = 4}
local minimum = "warn"

local function should_log(level)
    return rank[level] >= rank[minimum]
end

print(should_log("info"), should_log("error"))
```

```text output
false	true
```

Уровень говорит о важности. Порог отсекает подробности, которые сейчас не нужны.

```quiz lua-q-187
Что вернёт should_log("info") при пороге warn?
- [x] false
- [ ] true
- [ ] nil
> info ниже warn.
```

## Не писать секреты

```lua run
local function safe(text)
    return (string.gsub(text, "token=%S+", "token=***"))
end

print(safe("login token=abc123 ok"))
```

```text output
login token=*** ok
```

Журнал читают многие, поэтому ключи скрывают до записи.

## Найди ошибку

```lua run
local levels = {"debug", "info", "warn"}
print("info" > "debug", "warn" > "info", "error" > "warn")
```

```text output
true	true	false
```

Сравнили слова по алфавиту, а не важность: «error» оказалась меньше «warn». Дай уровням номера.

```pairs lua-q-2093
Соедини событие и уровень записи.
сработал таймер опроса, всё в порядке = debug
смена началась = info
датчик ответил со второй попытки = warn
заказ потерян, нужен человек = error
> Если на каждую мелочь писать `error`, настоящую беду никто не заметит.
```

```work
Журнал читают через месяц
Время, уровень, место, данные, и всегда в одном порядке. Тогда его ищут командой, а не глазами. Имена и ключи туда не пишут. И не каждый кадр: за час вырастет файл, который не откроется.
```

## Что запомнить

- Строки журнала одного вида.
- Уровни сравнивают по номерам.
- Секреты не пишут.
