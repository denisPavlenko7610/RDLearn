# Воспроизводимость

Сделаем случайный расчёт повторяемым.

## Архив Горизонта

Сбой случался раз в двадцать запусков и на столе не повторялся.

```lua run
local function generator(seed)
    local state = seed
    return function()
        state = (state * 75 + 74) % 65537
        return state
    end
end

local a, b = generator(5), generator(5)
print(a(), a())
print(b(), b())
```

```text output
449	33749
449	33749
```

Генератор с одним зерном даёт одну и ту же последовательность. Запиши зерно в журнал — и сбой можно повторить.

```quiz lua-q-176
Что нужно, чтобы повторить случайный сбой?
- [x] То же зерно и те же входы
- [ ] Тот же компьютер
- [ ] Ничего
> Последовательность определяется зерном.
```

## Число в диапазоне

```lua run
local function generator(seed)
    local state = seed
    return function()
        state = (state * 75 + 74) % 65537
        return state
    end
end

local roll = generator(1)
for _ = 1, 3 do
    print(roll() % 6 + 1)
end
```

```text output
6
6
6
```

`value % 6 + 1` даёт число от 1 до 6. Для настоящих игр берут библиотечный генератор с зерном, например `math.randomseed`.

```quiz lua-q-177
Что даёт value % 6 + 1?
- [x] Число от 1 до 6
- [ ] Число от 0 до 5
- [ ] Всегда 6
> Остаток 0..5 плюс один.
```

## Найди ошибку

```lua run
local state = 1
local function nextv()
    state = (state * 75 + 74) % 65537
    return state
end

local first = nextv()
local again = nextv()
print(first == again)
```

```text output
false
```

Это один поток значений, а не два одинаковых: чтобы повторить, создай новый генератор с тем же зерном.

## Что запомнить

- Зерно задаёт последовательность.
- Зерно записывают в журнал.
- Повтор начинают с нового генератора.
