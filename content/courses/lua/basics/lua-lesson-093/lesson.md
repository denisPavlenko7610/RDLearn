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

## Что запомнить

- Luau — диалект с дополнениями.
- `+=` и `continue` там, но не в 5.4.
- Переносимый код их избегает.
