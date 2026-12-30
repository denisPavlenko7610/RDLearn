# Несколько результатов по делу

Вернём результат и причину неудачи вместе.

## Архив Горизонта

Функция поиска возвращала `nil`, и было не понять: нет детали или сломался склад.

```lua run
local function find(stock, name)
    local count = stock[name]
    if not count then
        return nil, "нет такой детали"
    end
    return count
end

print(find({pump = 3}, "pump"))
print(find({}, "pump"))
```

```text output
3
nil	нет такой детали
```

Распространённый приём: при неудаче вернуть `nil` и строку с причиной. Вызывающий проверяет первое значение.

```quiz lua-q-110
Что вернёт find при отсутствии детали?
- [x] nil и строку с причиной
- [ ] false
- [ ] Ошибку
> Причина идёт вторым значением.
```

## Как это читать

```lua run
local function divide(a, b)
    if b == 0 then
        return nil, "деление на ноль"
    end
    return a / b
end

local value, problem = divide(1, 0)
if not value then
    print(problem)
else
    print(value)
end
```

```text output
деление на ноль
```

Ожидаемые неудачи возвращают значением, а не `error`. `error` оставляют для того, что не должно было случиться.

```quiz lua-q-111
Что лучше для ожидаемой неудачи?
- [x] Вернуть nil и причину
- [ ] Всегда error
- [ ] Молча вернуть 0
> Вызывающий решит, что делать.
```

## Найди ошибку

```lua run
local function find()
    return nil, "нет"
end

local value = find() or 0
print(value)
```

```text output
0
```

Причина потерялась: принято только первое значение, а `nil` заменён нулём. Прими оба: `local value, why = find()`.

```bug lua-q-1713
Причина неудачи всегда nil. Какая строка её теряет?
---
local function load(name)
    if name == "" then return nil, "пустое имя" end
    return "данные " .. name
end
local function open(name)
    local data = load(name) <-
    if not data then return nil end
    return data
end
print(open(""))
> Второе значение никуда не записали. Нужно `local data, why = load(name)` и дальше `return nil, why`.
```

```work
Что показать игроку
«Не хватает золота» и «магазин закрыт» требуют разных кнопок. Поэтому возвращают код причины, а слова подбирает экран. И код не меняют: по нему потом считают, на чём чаще всего спотыкаются.
```

## Что запомнить

- `nil, причина` — обычный отказ.
- Причину принимают второй переменной.
- `error` — для неожиданного.
