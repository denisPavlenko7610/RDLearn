# Ревью кода

Научимся замечать проблемы в чужом коде по списку вопросов.

## Архив Горизонта

Код прошёл проверку «на глаз» и уронил шлюз на первом же пустом списке.

```lua run
local function average(list)
    if #list == 0 then
        return nil
    end
    local total = 0
    for _, v in ipairs(list) do
        total = total + v
    end
    return total / #list
end

print(average({2, 4}), average({}))
```

```text output
3.0	nil
```

Вопросы для ревью: что на пустом входе, что на неверном типе, не меняется ли чужое состояние, понятны ли имена.

```quiz lua-q-168
Что спросить про функцию усреднения?
- [x] Что будет на пустом списке
- [ ] Какого цвета редактор
- [ ] Сколько в ней пробелов
> Пустой список приводит к делению на ноль.
```

## Побочные эффекты

```lua run
local function total(list)
    local copy = {}
    for i, v in ipairs(list) do copy[i] = v end
    table.sort(copy)
    return copy[#copy]
end

local data = {3, 1, 2}
print(total(data), table.concat(data, " "))
```

```text output
3	3 1 2
```

Побочный эффект — изменение чего-то вне функции. Здесь копия защищает данные вызывающего.

```quiz lua-q-169
Что такое побочный эффект?
- [x] Изменение внешнего состояния
- [ ] Ошибка синтаксиса
- [ ] Возвращаемое значение
> Его нужно замечать и называть.
```

## Найди ошибку

```lua run
local function largest(list)
    table.sort(list)
    return list[#list]
end

local data = {3, 1, 2}
largest(data)
print(table.concat(data, " "))
```

```text output
1 2 3
```

Функция изменила переданный список. Сортируй копию.

## Что запомнить

- Проверяют пустые и неверные входы.
- Называют побочные эффекты.
- Копия защищает вызывающего.
