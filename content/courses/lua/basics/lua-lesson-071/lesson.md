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

```compare lua
local count, reason = find(stock, "bolt")
=== python
count, reason = find(stock, "bolt")
> Python распаковывает пару из кортежа. В Lua функция может вернуть два отдельных значения. Для нулевого остатка в Python проверяй count is None, поскольку ноль тоже считается ложным.
=== javascript typescript
const [count, reason] = find(stock, "bolt");
> Пара приходит в массиве. При отсутствии записи договоримся возвращать null. Сравнение count === null отличает пропуск от нулевого остатка.
=== java
var result = find(stock, "bolt");
var count = result.count();
var reason = result.reason();
> Поля результата можно назвать в record. Для отсутствующего количества подходит Integer со значением null.
=== csharp
var (count, reason) = Find(stock, "bolt");
> Распаковка кортежа даёт две переменные. Тип int? позволяет различить нулевой остаток и отсутствие записи.
=== cpp
auto [count, reason] = findPart(stock, "bolt");
> Структурная привязка разбирает пару. Для первого элемента удобно взять std::optional<int>, чтобы сохранить ноль как допустимый остаток.
=== c
struct Result result = find_part(stock, "bolt");
> В структуре можно хранить count и reason. Пусть пустой указатель reason означает успех. Тогда количество читаем только при успехе.
=== go
count, err := find(stock, "bolt")
> Сначала проверяем err. Количество 0 допустимо и при успешном поиске.
=== kotlin
val (count, reason) = find(stock, "bolt")
> Поиск возвращает количество и причину отказа. Ноль означает, что запись есть, но запас исчерпан. При отсутствии записи проверяем причину.
=== swift
let (count, reason) = find(stock, "bolt")
> Поиск возвращает количество и причину отказа. Ноль означает, что запись есть, но запас исчерпан. При отсутствии записи проверяем причину.
=== php
[$count, $reason] = find($stock, "bolt");
> Поиск возвращает количество и причину отказа. Ноль означает, что запись есть, но запас исчерпан. При отсутствии записи проверяем причину.
=== rust
let result = find(stock, "bolt");
match result {
    Ok(count) => println!("{}", count),
    Err(reason) => println!("{}", reason),
}
> Result хранит либо количество, либо причину. Ветка Ok(0) означает успешный поиск.
```

```work
Что показать игроку
«Не хватает золота» и «магазин закрыт» требуют разных кнопок. Поэтому возвращают код причины, а слова подбирает экран. И код не меняют: по нему потом считают, на чём чаще всего спотыкаются.
```

## Что запомнить

- `nil, причина` — обычный отказ.
- Причину принимают второй переменной.
- `error` — для неожиданного.
