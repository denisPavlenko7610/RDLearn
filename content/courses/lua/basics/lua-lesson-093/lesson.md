# Luau

Познакомимся с диалектом, который используют в Roblox.

## Архив Горизонта

Из Roblox прислали сценарий с `+=`, и обычный Lua его не разобрал.

Luau — диалект, выросший из Lua 5.1: в нём есть составные присваивания `+=`, `continue` и необязательные типы. Обычный Lua 5.4 этот код не разберёт. Поэтому такой пример дан для чтения:

```lua
local total: number = 0
for _, value in ipairs({1, 2, 3}) do
    if value == 2 then
        continue
    end
    total += value
end
print(total)
```

В Lua 5.4 то же самое записывают так:

```lua run
local total = 0
for _, value in ipairs({1, 2, 3}) do
    if value ~= 2 then
        total = total + value
    end
end
print(total)
```

```text output
4
```

Переносимость начинается с того, чтобы знать, где писать `+=` и `continue`, а где — нет.

```quiz lua-q-154
Что из этого разберёт Lua 5.4?
- [x] total = total + value
- [ ] total += value
- [ ] continue
> += и continue есть в Luau.
```

```quiz lua-q-155
Как обойтись без continue?
- [x] Обернуть тело в if с обратным условием
- [ ] Написать break
- [ ] Никак
> Тело выполняется только для нужных значений.
```

## Найди ошибку

```lua run broken
local x = 1
x += 1
```

`+=` не входит в Lua 5.4. Пиши `x = x + 1`.

```predict lua-q-1933
Сценарий на Luau с continue переписали на Lua 5.4. Что он напечатает?
---
local log = {}
for i = 1, 5 do
    if i % 2 == 1 then
        goto next
    end
    log[#log + 1] = i
    ::next::
end
print(table.concat(log, " "))
= 2 4
> В Lua 5.2 и новее есть `goto` с меткой. Переход на `::next::` в конце тела делает то же, что `continue`.
```

```work
Один из самых популярных диалектов
На Luau пишут миллионы игр Roblox. В нём есть типы, `continue`, `+=` и проверка прямо в редакторе: `--!strict` в первой строке. Начинать с обычного Lua не зря: девять десятых совпадает.
```

## Что запомнить

- Luau — диалект с дополнениями.
- `+=` и `continue` там, но не в 5.4.
- Переносимый код их избегает.
