# Фикстуры

Подготовим одинаковые свежие данные для каждой проверки.

## Архив Горизонта

Второй тест падал только после первого: первый подменил список ящиков.

```lua run
local function fresh_stock()
    return {pump = 3}
end

local function test_take()
    local stock = fresh_stock()
    stock.pump = stock.pump - 1
    assert(stock.pump == 2)
end

local function test_full()
    assert(fresh_stock().pump == 3)
end

test_take()
test_full()
print("оба прошли")
```

```text output
оба прошли
```

Фикстура — заготовка данных. Функция отдаёт новую копию на каждый вызов, и тесты не мешают друг другу.

```quiz lua-q-144
Почему общий список на все тесты опасен?
- [x] Изменения одного теста видят другие
- [ ] Lua не разрешает общие списки
- [ ] Тесты станут медленными
> Тесты должны проходить в любом порядке.
```

## Уборка после теста

```lua run
local cleaned = false
local function with_stock(test)
    local stock = {pump = 3}
    local ok, err = pcall(test, stock)
    cleaned = true
    return ok, err
end

local ok = with_stock(function() error("упал") end)
print(ok, cleaned)
```

```text output
false	true
```

Уборку ставят после `pcall`, чтобы она выполнялась и при провале.

```quiz lua-q-145
Когда должна выполниться уборка?
- [x] Всегда, даже после провала
- [ ] Только после успеха
- [ ] Никогда
> Иначе следующий тест получит мусор.
```

## Найди ошибку

```lua run
local shared = {pump = 3}
local function test_a() shared.pump = shared.pump - 1 end
local function test_b() return shared.pump == 3 end

test_a()
print(test_b())
```

```text output
false
```

Данные общие, и порядок тестов решает результат. Делай их заново для каждого.

```order lua-q-1883
Расставь шаги одного теста со складом.
1. создать свежий склад
2. взять со склада один насос
3. сравнить остаток с ожидаемым
4. убрать за собой, даже если сравнение не сошлось
> Подготовка, действие, проверка, уборка. Уборка идёт после `pcall`, поэтому провал её не отменит.
```

## Что запомнить

- Фикстура даёт свежие данные.
- Тесты не зависят от порядка.
- Уборка выполняется всегда.
