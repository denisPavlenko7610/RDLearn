# Протокол входа

Договоримся, в каком виде приходят данные, и отклоним всё остальное.

## Архив Горизонта

Одна часть слала `count`, другая `cnt`, третья `"5"`.

```lua run
local function parse(message)
    if type(message) ~= "table" then return nil, "не таблица" end
    if type(message.kind) ~= "string" then return nil, "нет kind" end
    if type(message.count) ~= "number" then return nil, "count не число" end
    return message
end

print(parse({kind = "add", count = 2}).count)
print(select(2, parse({kind = "add", count = "2"})))
```

```text output
2
count не число
```

Протокол — договорённость о полях и типах сообщения. Функция разбора проверяет её на входе, и дальше программа работает только с верными данными.

```quiz lua-q-162
Где проверять формат сообщения?
- [x] На входе, один раз
- [ ] В каждой функции дальше
- [ ] Нигде
> Всё внутри получает проверенные данные.
```

## Версия протокола

```lua run
local function accept(message)
    if message.version ~= 2 then
        return "неизвестная версия"
    end
    return "принято"
end

print(accept({version = 2}), accept({version = 1}))
```

```text output
принято	неизвестная версия
```

Поле версии позволяет явно отказать старому формату вместо того, чтобы молча понять его неверно.

```quiz lua-q-163
Зачем поле version?
- [x] Отличить формат и отказать явно
- [ ] Ускорить разбор
- [ ] Заменить kind
> Неизвестную версию не угадывают.
```

## Найди ошибку

```lua run
local function parse(m)
    return m.count or 0
end
print(parse({cnt = 5}))
```

```text output
0
```

Опечатка в имени поля прошла незаметно. Проверяй обязательные поля и отклоняй неизвестные.

## Что запомнить

- Вход проверяют один раз.
- Неверное отклоняют с причиной.
- Версию формата указывают явно.
