# Сортировка и соединение

Приведём список в порядок и соберём из него одну строку.

## Архив Горизонта

Утренний список дежурных Зои каждый раз читался в другом порядке, и замену искали дважды.

```lua run
local names = {"Мира", "Кай", "Рен"}
table.sort(names)
print(table.concat(names, ", "))
```

```text output
Кай, Мира, Рен
```

`table.sort` меняет сам список по возрастанию. `table.concat` склеивает элементы с разделителем в строку.

```quiz lua-q-026
Что делает table.sort(list)?
- [x] Меняет порядок в самом списке
- [ ] Возвращает новый отсортированный список
- [ ] Сортирует только числа
> Исходный список изменяется, поэтому копию делают заранее.
```

## Свой порядок

```lua run
local scores = {4, 9, 2}
table.sort(scores, function(a, b) return a > b end)
print(table.concat(scores, " "))
```

```text output
9 4 2
```

Вторым аргументом передают функцию, которая отвечает, должен ли `a` стоять раньше `b`. Она обязана давать `false` для равных элементов.

```quiz lua-q-027
Какая функция сортирует по убыванию?
- [x] function(a, b) return a > b end
- [ ] function(a, b) return a < b end
- [ ] function(a, b) return a >= b end
> Для равных значений функция должна говорить false.
```

## Найди ошибку

```lua run
local list = {3, 1, 2}
local sorted = table.sort(list)
print(sorted)
print(table.concat(list, " "))
```

```text output
nil
1 2 3
```

`table.sort` ничего не возвращает. Пользуйся самим `list`.

```bug lua-q-1293
Сортировка по убыванию иногда падает с «invalid order function». Какая строка виновата?
---
local scores = {5, 9, 5, 2}
table.sort(scores, function(a, b)
    return a >= b <-
end)
print(table.concat(scores, " "))
> Для двух пятёрок функция отвечает `true` в обе стороны: каждая должна стоять раньше другой. Нужно строгое `a > b`.
```

## Что запомнить

- `table.sort` меняет список на месте.
- `table.concat` склеивает в строку.
- Функция сравнения не должна считать равных «меньше».
