# Тестовый набор

Соберём проверки в список и получим отчёт одним запуском.

## Архив Горизонта

Тесты запускали по одному и забывали половину.

```lua run
local tests = {
    {name = "сумма", run = function() assert(1 + 1 == 2) end},
    {name = "деление", run = function() assert(7 // 2 == 4) end},
}

local passed = 0
for _, t in ipairs(tests) do
    local ok = pcall(t.run)
    if ok then
        passed = passed + 1
    else
        print("провал:", t.name)
    end
end
print(passed .. "/" .. #tests)
```

```text output
провал:	деление
1/2
```

Тесты в таблице, запуск в цикле, каждый под `pcall`: провал одного не мешает остальным. Во втором тесте неверно ожидание: `7 // 2` равно 3.

```quiz lua-q-148
Почему каждый тест под pcall?
- [x] Один провал не останавливает остальные
- [ ] Так тесты быстрее
- [ ] Без этого assert не работает
> Нужен полный отчёт.
```

## Код выхода словами

```lua run
local failed = 1
local result = failed == 0 and "все прошли" or "есть провалы"
print(result)
```

```text output
есть провалы
```

Итог формулируют однозначно, чтобы по нему можно было решить, выпускать или нет.

```quiz lua-q-149
Что значит failed == 0?
- [x] Все тесты прошли
- [ ] Ни одного теста нет
- [ ] Всё сломано
> Ноль провалов.
```

## Найди ошибку

```lua run
local tests = {}
local failed = 0
for _, t in ipairs(tests) do
    if not pcall(t) then failed = failed + 1 end
end
print(failed == 0 and "все прошли" or "есть провалы")
```

```text output
все прошли
```

Пустой набор «прошёл». Проверь, что тестов больше нуля.

```bug lua-q-1903
Один тест упал, а отчёт пишет «3/3». Какая строка считает неверно?
---
local passed = 0
for _, test in ipairs(tests) do
    local ok = pcall(test)
    passed = passed + 1 <-
end
print(passed .. "/" .. #tests)
> Результат `pcall` получили и не использовали. Прибавлять нужно внутри `if ok then`.
```

## Что запомнить

- Тесты хранят списком.
- Провал одного не останавливает отчёт.
- Пустой набор — не успех.
