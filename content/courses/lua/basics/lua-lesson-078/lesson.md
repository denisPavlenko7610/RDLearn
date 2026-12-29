# Разреженные таблицы

Поймём, почему `#` подводит, когда в списке дырки.

## Архив Горизонта

Список ячеек склада пустел в середине, и счёт `#cells` перестал сходиться.

```lua run
local cells = {}
cells[1] = "a"
cells[5] = "b"

local count = 0
for _ in pairs(cells) do
    count = count + 1
end
print(count)
```

```text output
2
```

Разреженная таблица — с пропусками в номерах. `#` для неё не определён однозначно, `ipairs` остановится на первой дырке. Все занятые ключи перебирает `pairs`.

```quiz lua-q-124
Как посчитать занятые ячейки в таблице с дырками?
- [x] Перебрать pairs
- [ ] Взять #
- [ ] ipairs
> pairs видит все ключи.
```

## Порядок pairs не задан

```lua run
local cells = {[10] = "j", [2] = "b", [7] = "g"}
local keys = {}
for k in pairs(cells) do
    table.insert(keys, k)
end
table.sort(keys)
print(table.concat(keys, " "))
```

```text output
2 7 10
```

`pairs` обходит ключи в неопределённом порядке. Если нужен порядок, соберите ключи и отсортируйте.

```quiz lua-q-125
Гарантирует ли pairs порядок ключей?
- [x] Нет
- [ ] Да, по возрастанию
- [ ] Да, по порядку добавления
> Для порядка сортируйте ключи сами.
```

## Найди ошибку

```lua run
local cells = {"a", nil, "c"}
local count = 0
for _ in ipairs(cells) do
    count = count + 1
end
print(count)
```

```text output
1
```

`ipairs` остановился на дырке. Считайте через `pairs`.

## Что запомнить

- Дырки ломают `#` и `ipairs`.
- `pairs` обходит все ключи, порядок не задан.
- Для порядка сортируют ключи.
