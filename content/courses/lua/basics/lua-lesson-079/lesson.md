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

```compare lua
local allowed = {Kai = true, Mira = true}
local found = allowed["Kai"] == true
=== python
allowed = {"Kai", "Mira"}
found = "Kai" in allowed
> Имя служит ключом. Множество хранит каждый ключ один раз, а проверка принадлежности для Kai даёт истину.
=== javascript typescript
const allowed = new Set(["Kai", "Mira"]);
const found = allowed.has("Kai");
> Имя служит ключом. Множество хранит каждый ключ один раз, а проверка принадлежности для Kai даёт истину.
=== java
var allowed = Set.of("Kai", "Mira");
boolean found = allowed.contains("Kai");
> Set.of создаёт неизменяемое множество. Повтор имени при создании вызовет исключение, тогда как запись true по тому же ключу в Lua просто обновит значение.
=== csharp
var allowed = new HashSet<string> { "Kai", "Mira" };
bool found = allowed.Contains("Kai");
> Имя служит ключом. Множество хранит каждый ключ один раз, а проверка принадлежности для Kai даёт истину.
=== cpp
std::unordered_set<std::string> allowed{"Kai", "Mira"};
bool found = allowed.contains("Kai");
> В C++20 contains проверяет наличие ключа. Как и в Lua, отдельный список для перебора имён не нужен.
=== c
enum { KAI, MIRA, REN };
int allowed[] = {1, 1, 0};
int found = allowed[KAI];
> Для фиксированного списка имён можно дать каждому свой индекс. Единица означает допуск, ноль — его отсутствие.
=== php
$allowed = ["Kai" => true, "Mira" => true];
$found = isset($allowed["Kai"]);
> Храним только ключи допущенных людей. Для отзыва доступа удаляем ключ, поскольку isset вернёт истину даже для значения false.
=== go
allowed := map[string]struct{}{"Kai": {}, "Mira": {}}
_, found := allowed["Kai"]
> Значения карты — пустые структуры. Второй результат чтения показывает, присутствует ли ключ.
=== kotlin
val allowed = setOf("Kai", "Mira")
val found = "Kai" in allowed
> Имя служит ключом. Множество хранит каждый ключ один раз, а проверка принадлежности для Kai даёт истину.
=== swift
let allowed: Set = ["Kai", "Mira"]
let found = allowed.contains("Kai")
> Имя служит ключом. Множество хранит каждый ключ один раз, а проверка принадлежности для Kai даёт истину.
=== rust
let allowed = std::collections::HashSet::from(["Kai", "Mira"]);
let found = allowed.contains("Kai");
> Имя служит ключом. Множество хранит каждый ключ один раз, а проверка принадлежности для Kai даёт истину.
```

```work
Друзья, права, прочитанное
Открыта ли дверь для этого ключа, видел ли игрок подсказку: везде вопрос «есть или нет». Пишут `seen[id] = true` и спрашивают так же. Размер множества `#` не покажет, счётчик ведут рядом.
```

## Что запомнить

- Множество — таблица ключей со значением true.
- Проверка наличия не требует перебора.
- Повторы исчезают сами.
