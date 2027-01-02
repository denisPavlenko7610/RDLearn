# Сортировка записей

Отсортируем список объектов по полю, а при равенстве — по другому.

## Архив Горизонта

Дежурных сортировали по смене, и внутри одной смены имена каждый раз шли вразброс.

```lua run
local crew = {
    {name = "Рен", shift = 2},
    {name = "Кай", shift = 1},
    {name = "Мира", shift = 1},
}
table.sort(crew, function(a, b)
    if a.shift ~= b.shift then
        return a.shift < b.shift
    end
    return a.name < b.name
end)
for _, p in ipairs(crew) do
    print(p.shift, p.name)
end
```

```text output
1	Кай
1	Мира
2	Рен
```

Функция сравнения сначала смотрит на главный ключ, а при равенстве — на второй. Так порядок становится полным и повторяемым.

```quiz lua-q-120
Зачем сравнивать имя при равной смене?
- [x] Порядок равных элементов иначе не определён
- [ ] Чтобы сортировка шла быстрее
- [ ] Без этого ошибка
> table.sort не обещает сохранить исходный порядок равных.
```

## Строгое «меньше»

```lua run
local list = {3, 1, 2}
table.sort(list, function(a, b) return a < b end)
print(table.concat(list, " "))
```

```text output
1 2 3
```

Функция должна отвечать «a строго раньше b». Для равных — `false`. С `<=` сортировка может завершиться ошибкой «invalid order function».

```quiz lua-q-121
Какое сравнение правильно для table.sort?
- [x] a < b
- [ ] a <= b
- [ ] a == b
> Равные элементы не должны считаться «меньше».
```

## Найди ошибку

```lua run
local crew = {{name = "b", n = 1}, {name = "a", n = 1}}
table.sort(crew, function(x, y) return x.n < y.n end)
print(#crew)
```

```text output
2
```

Сортировка отработала, но порядок равных не задан, и в отчёте имена могут меняться местами. Добавь второй ключ `name`.

```fill lua-q-1763
Сначала больше очков, при равенстве — имя по алфавиту. Чем закончить функцию сравнения?
---
table.sort(crew, function(a, b)
    if a.score ~= b.score then
        return a.score > b.score
    end
    return [[a.name < b.name|a.name > b.name|true]]
end)
> `true` для любых двух равных нарушило бы строгий порядок, и сортировка могла бы упасть.
```

```compare lua
table.sort(crew, function(a, b)
    if a.shift == b.shift then return a.id < b.id end
    return a.shift < b.shift
end)
=== python
crew.sort(key=lambda row: (row["shift"], row["id"]))
> Кортеж задаёт порядок ключей. До второго элемента сравнение доходит только при равенстве первых.
=== javascript typescript
crew.sort((a, b) => a.shift - b.shift || a.id - b.id);
> Для небольших целых разность даёт знак сравнения. При равных сменах получается ноль и выполняется сравнение по id. В Lua ноль считается истинным.
=== java
crew.sort(Comparator.comparingInt(Member::shift).thenComparingInt(Member::id));
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
=== csharp
var ordered = crew.OrderBy(m => m.Shift).ThenBy(m => m.Id).ToList();
> ThenBy добавляет второй ключ. Результат записываем в новый список, исходный порядок в crew сохраняется.
=== cpp
std::sort(crew.begin(), crew.end(), [](const auto& a, const auto& b) {
    return std::tie(a.shift, a.id) < std::tie(b.shift, b.id);
});
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
=== c
int compare(const void *x, const void *y) {
    const struct Member *a = x, *b = y;
    if (a->shift != b->shift) return a->shift < b->shift ? -1 : 1;
    return (a->id > b->id) - (a->id < b->id);
}
> Функция сравнения для qsort возвращает отрицательное число, ноль или положительное число. В Lua достаточно ответа на вопрос, идёт ли первая запись раньше второй.
=== php
usort($crew, fn($a, $b) => [$a['shift'], $a['id']] <=> [$b['shift'], $b['id']]);
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
=== go
sort.Slice(crew, func(i, j int) bool {
    a, b := crew[i], crew[j]
    if a.Shift == b.Shift { return a.ID < b.ID }
    return a.Shift < b.Shift
})
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
=== kotlin
crew.sortWith(compareBy({ it.shift }, { it.id }))
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
=== swift
crew.sort { ($0.shift, $0.id) < ($1.shift, $1.id) }
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
=== rust
crew.sort_by_key(|m| (m.shift, m.id));
> Сначала сравниваем номера смен, затем числовые идентификаторы. В одной смене запись с id 3 идёт раньше записи с id 7.
```

```work
invalid order function
Такую ошибку даёт сравнение через `<=`: оно говорит «да» для равных, и сортировка теряется. Всегда строго меньше. Хуже, что ошибка появляется не каждый раз, а только на некоторых списках.
```

## Что запомнить

- Сравнивают по главному ключу, потом по второму.
- Функция говорит «строго раньше».
- Порядок равных не сохраняется сам.
