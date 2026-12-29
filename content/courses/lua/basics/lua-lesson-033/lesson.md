# Зависимости

Пусть часть программы получает то, что ей нужно, извне, а не берёт сама.

## Архив Горизонта

Проверку ночного режима можно было провести только ночью: функция сама смотрела на часы.

```lua run
local function make_door(clock)
    local door = {}
    function door.mode()
        if clock() < 6 then
            return "ночь"
        end
        return "день"
    end
    return door
end

print(make_door(function() return 3 end).mode())
print(make_door(function() return 14 end).mode())
```

```text output
ночь
день
```

Функция `clock` передана параметром. Это зависимость: то, что нужно коду извне. Подставив свои часы, режим проверяют в любое время.

```quiz lua-q-034
Зачем передавать clock параметром?
- [x] Чтобы подставить в проверке нужное время
- [ ] Чтобы функция работала быстрее
- [ ] Без этого нельзя вернуть строку
> Настоящие часы в проверке не нужны.
```

## Зависимости между модулями

```lua run
local math_tools = {}
function math_tools.double(x)
    return x * 2
end

local report = {}
function report.make(tools, value)
    return "итог " .. tools.double(value)
end

print(report.make(math_tools, 4))
```

```text output
итог 8
```

`report` не знает, откуда взялся `double`. Зависит он только от обещания: у `tools` есть такая функция.

```quiz lua-q-035
Что нужно report от переданной таблицы?
- [x] Функция double
- [ ] Особое имя таблицы
- [ ] Ничего
> Подойдёт любая таблица с такой функцией.
```

## Найди ошибку

```lua run crash
local report = {}
function report.make(tools, value)
    return tools.double(value)
end

print(report.make({}, 4))
```

Пустая таблица не дала `double`, вызов `nil` падает. Передавай таблицу с нужной функцией или проверяй её.

## Что запомнить

- Зависимости передают параметрами.
- Так код легко проверить.
- Договариваются о функциях, а не об именах таблиц.
