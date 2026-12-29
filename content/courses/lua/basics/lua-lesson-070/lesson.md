# Покрытие веток

Проверим, что тесты проходят по каждой ветке, а не по одной.

## Архив Горизонта

Все тесты были зелёными, а ветка «мало топлива» не выполнялась ни разу.

```lua run
local hits = {}
local function grade(fuel)
    if fuel <= 0 then
        hits.empty = true
        return "пусто"
    elseif fuel < 10 then
        hits.low = true
        return "мало"
    end
    hits.ok = true
    return "норма"
end

grade(50)
grade(3)
print(hits.empty, hits.low, hits.ok)
```

```text output
nil	true	true
```

Ветка, в которую тесты ни разу не заходили, остаётся непроверенной. Отметки `hits` показывают пропущенную. Значения на границах (0, 10) — первые кандидаты в тесты.

```quiz lua-q-108
Что говорит hits.empty == nil после тестов?
- [x] Ветка «пусто» не проверялась
- [ ] Ветка работает верно
- [ ] Значение равно нулю
> Не выполнялась — значит, не проверена.
```

## Случаи по веткам

```lua run
local function grade(fuel)
    if fuel <= 0 then return "пусто" end
    if fuel < 10 then return "мало" end
    return "норма"
end

local cases = {{-1, "пусто"}, {0, "пусто"}, {9, "мало"}, {10, "норма"}}
for _, case in ipairs(cases) do
    assert(grade(case[1]) == case[2])
end
print("все ветки проверены")
```

```text output
все ветки проверены
```

По случаю на каждую ветку и по паре на каждую границу.

```quiz lua-q-109
Какие значения проверить для условия fuel < 10?
- [x] 9 и 10
- [ ] Только 5
- [ ] Только 100
> Граница — там, где меняется ответ.
```

## Найди ошибку

```lua run
local function grade(fuel)
    if fuel < 10 then return "мало" end
    if fuel <= 0 then return "пусто" end
    return "норма"
end

print(grade(0))
```

```text output
мало
```

Ветка «пусто» недостижима: её перехватывает первая. Проверяй строгое условие раньше.

## Что запомнить

- Тесты должны заходить в каждую ветку.
- Границы проверяют с двух сторон.
- Недостижимая ветка — ошибка порядка.
