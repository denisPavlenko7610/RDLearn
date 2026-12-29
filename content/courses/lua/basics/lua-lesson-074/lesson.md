# Функции высшего порядка

Передадим функцию в функцию.

## Архив Горизонта

Три похожих цикла: отобрать тревоги, отобрать пустые, отобрать старые.

```lua run
local function filter(list, keep)
    local result = {}
    for _, value in ipairs(list) do
        if keep(value) then
            table.insert(result, value)
        end
    end
    return result
end

local high = filter({3, 9, 5, 10}, function(x) return x > 8 end)
print(table.concat(high, " "))
```

```text output
9 10
```

Функция высшего порядка получает функцию как аргумент или возвращает её. Здесь `filter` знает, как идти по списку, а что оставить — решает переданная функция.

```quiz lua-q-116
Что меняется между тремя задачами отбора?
- [x] Только условие, то есть переданная функция
- [ ] Весь цикл
- [ ] Тип списка
> Общий цикл пишут один раз.
```

## Преобразовать каждый

```lua run
local function map(list, change)
    local result = {}
    for i, value in ipairs(list) do
        result[i] = change(value)
    end
    return result
end

print(table.concat(map({1, 2, 3}, function(x) return x * x end), " "))
```

```text output
1 4 9
```

`map` создаёт новый список из преобразованных элементов, исходный не меняется.

```quiz lua-q-117
Меняет ли map исходный список?
- [x] Нет, возвращает новый
- [ ] Да
- [ ] Только первый элемент
> Результат собирается отдельно.
```

## Найди ошибку

```lua run
local function apply(list, change)
    for _, value in ipairs(list) do
        change(value)
    end
    return list
end

local r = apply({1, 2}, function(x) return x * 10 end)
print(table.concat(r, " "))
```

```text output
1 2
```

Результат функции выброшен. Записывай его в новый список.

## Что запомнить

- Функции передают как значения.
- `filter` отбирает, `map` преобразует.
- Исходный список не меняют.
