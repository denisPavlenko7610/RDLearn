# Множества

Будем быстро отвечать на вопрос «есть ли это уже».

## Архив Горизонта

Пропуск искали перебором всего списка на каждом входе.

```lua run
local allowed = {}
for _, name in ipairs({"Кай", "Мира", "Кай"}) do
    allowed[name] = true
end

print(allowed["Мира"], allowed["Рен"])
```

```text output
true	nil
```

Множество — набор без повторов. В Lua это таблица, где значение — ключ, а содержимое `true`. Проверка «есть ли» не требует перебора.

```quiz lua-q-126
Что вернёт allowed["Рен"], если Рена нет?
- [x] nil
- [ ] false
- [ ] Ошибку
> Отсутствующий ключ — nil.
```

## Объединение и пересечение

```lua run
local a = {x = true, y = true}
local b = {y = true, z = true}

local both = {}
for k in pairs(a) do
    if b[k] then
        table.insert(both, k)
    end
end
table.sort(both)
print(table.concat(both, " "))
```

```text output
y
```

Пересечение: берём ключи первого, которые есть во втором. Объединение — все ключи обоих.

```quiz lua-q-127
Что такое пересечение множеств?
- [x] Элементы, которые есть в обоих
- [ ] Элементы хотя бы одного
- [ ] Элементы только первого
> Оба условия одновременно.
```

## Найди ошибку

```lua run
local set = {}
table.insert(set, "a")
print(set["a"])
```

```text output
nil
```

`insert` положил значение под номером 1, а не под ключом `"a"`. Пиши `set["a"] = true`.

```order lua-q-1793
Собери подсчёт разных имён в списке.
1. local seen, count = {}, 0
2. for _, name in ipairs(names) do
3. if not seen[name] then
4. seen[name] = true
5. count = count + 1
6. end end
7. print(count)
> Размер множества через `#` не узнать: ключи у него не номера. Поэтому рядом ведут счётчик.
```

## Что запомнить

- Множество — таблица ключей со значением true.
- Проверка наличия не требует перебора.
- Повторы исчезают сами.
