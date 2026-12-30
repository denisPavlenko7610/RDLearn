# Что видно снаружи

Отделим то, чем можно пользоваться, от внутренних деталей.

## Архив Горизонта

Кто-то вызвал внутреннюю «подгонку» склада напрямую и сломал счёт.

```lua run
local function make_counter()
    local count = 0
    local api = {}

    function api.add()
        count = count + 1
    end

    function api.value()
        return count
    end

    return api
end

local counter = make_counter()
counter.add()
counter.add()
print(counter.value(), counter.count)
```

```text output
2	nil
```

`count` — локальная переменная внутри функции. Снаружи виден только то, что положили в `api`. Это называется интерфейс.

```quiz lua-q-032
Почему counter.count равен nil?
- [x] Переменную count не клали в таблицу api
- [ ] Её стёрла программа
- [ ] count нельзя читать из таблицы
> Локальные имена остаются внутри.
```

## Каждый вызов свой

```lua run
local function make_counter()
    local count = 0
    return function()
        count = count + 1
        return count
    end
end

local a, b = make_counter(), make_counter()
print(a(), a(), b())
```

```text output
1	2	1
```

Каждый вызов `make_counter` создаёт свою `count`. Функция помнит переменную, рядом с которой была создана: это замыкание.

```quiz lua-q-033
Делят ли a и b одну переменную count?
- [x] Нет, у каждой своя
- [ ] Да, одна на всех
- [ ] Только если count глобальная
> Новый вызов — новые локальные переменные.
```

## Найди ошибку

```lua run
local api = {}
local secret = 5

api.secret = secret
api.secret = 99
print(secret, api.secret)
```

```text output
5	99
```

Поле получило копию числа, а не связь с переменной. Чтобы управлять переменной, дай функцию доступа.

```fill lua-q-1323
Какое поле отдать наружу, чтобы число нельзя было испортить?
---
local function make()
    local count = 0
    return {
        add = function() count = count + 1 end,
        value = [[function() return count end|count|function() count = 0 end]],
    }
end
> Просто `count` скопировал бы ноль и больше не менялся. Функция каждый раз читает свежее значение.
```

```work
Чем меньше видно, тем проще менять
Что лежит в `M`, тем кто-нибудь воспользуется. Поэтому внутренние функции оставляют `local`. Тогда их можно переписать за вечер и никого не предупреждать. В общей библиотеке это бережёт месяцы.
```

## Что запомнить

- Наружу отдают только то, что нужно.
- Локальные имена остаются внутри.
- Замыкание помнит свои переменные.
