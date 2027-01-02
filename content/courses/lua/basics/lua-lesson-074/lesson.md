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

```predict lua-q-1743
Сначала отбор, потом преобразование. Что напечатает программа?
---
local function map(list, f)
    local r = {}
    for i, v in ipairs(list) do r[i] = f(v) end
    return r
end
local function filter(list, keep)
    local r = {}
    for _, v in ipairs(list) do
        if keep(v) then r[#r + 1] = v end
    end
    return r
end
local even = filter({1, 2, 3, 4}, function(x) return x % 2 == 0 end)
print(table.concat(map(even, function(x) return x * 10 end), " "))
= 20 40
> Каждая функция возвращает новый список, поэтому их легко соединять в любом порядке.
```

```compare lua
local high = filter({3, 9, 8}, function(x) return x > 8 end)
=== python
high = list(filter(lambda x: x > 8, [3, 9, 8]))
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
=== javascript typescript
const high = [3, 9, 8].filter(x => x > 8);
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
=== java
var high = List.of(3, 9, 8).stream().filter(x -> x > 8).toList();
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
=== csharp
var high = new[] { 3, 9, 8 }.Where(x => x > 8).ToArray();
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
=== cpp
std::vector<int> values{3, 9, 8};
auto high = values | std::views::filter([](int x) { return x > 8; });
> В C++20 представление проверяет элементы при обходе. Исходный вектор должен оставаться доступным.
=== c
int above(int x) { return x > 8; }
int keep(int x, int (*rule)(int)) { return rule(x); }
> Функция keep получает указатель на правило. В цикле вызов keep(x, above) решает, добавлять ли очередное число.
=== go
high := filter([]int{3, 9, 8}, func(x int) bool { return x > 8 })
> Как и в Lua, здесь filter — своя функция обхода. Она вызывает переданное правило для каждого числа.
=== kotlin
val high = listOf(3, 9, 8).filter { it > 8 }
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
=== swift
let high = [3, 9, 8].filter { $0 > 8 }
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
=== php
$high = array_filter([3, 9, 8], fn($x) => $x > 8);
> В результате остаётся 9 с исходным ключом 1. Для нумерации с нуля можно применить array_values.
=== rust
let high: Vec<_> = vec![3, 9, 8].into_iter().filter(|&x| x > 8).collect();
> Передаём правило отбора как функцию. Из 3, 9 и 8 проходит только 9. Значение на границе исключено строгим сравнением.
```

```work
Удобно, но не в каждом кадре
В Lua нет готовых `map` и `filter`, их пишут за вечер или берут из библиотеки. Для меню и отчётов хорошо. В коде, который работает шестьдесят раз в секунду, обычный цикл не создаёт новых таблиц и поэтому лучше.
```

## Что запомнить

- Функции передают как значения.
- `filter` отбирает, `map` преобразует.
- Исходный список не меняют.
