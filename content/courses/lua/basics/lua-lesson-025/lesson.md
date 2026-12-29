# Локальные имена и декомпозиция

Разделим программу на небольшие части и не дадим именам мешать друг другу.

## Архив Горизонта

Общая переменная `total` у Веры менялась в трёх местах, и никто не знал, какое из них врёт.

```lua run
local total = 100

local function add(a, b)
    local total = a + b
    return total
end

print(add(2, 3), total)
```

```text output
5	100
```

`local` внутри функции создаёт своё имя. Внешняя `total` не изменилась. Без `local` присваивание меняет переменную снаружи.

```quiz lua-q-018
Что напечатает внешний total после вызова add?
- [x] Прежнее значение
- [ ] Сумму из функции
- [ ] nil
> Внутренняя переменная своя.
```

## Маленькие функции

```lua run
local function valid(weight)
    return weight > 0
end

local function price(weight)
    return 10 + weight * 2
end

local function report(weight)
    if not valid(weight) then
        return "отклонено"
    end
    return "цена " .. price(weight)
end

print(report(3))
print(report(-1))
```

```text output
цена 16
отклонено
```

Декомпозиция — разбиение задачи на части: проверка, расчёт, сообщение. Каждую часть легко проверить отдельно.

```quiz lua-q-019
Зачем выносить проверку в valid?
- [x] Правило живёт в одном месте, и его легко проверить
- [ ] Программа сама станет быстрее
- [ ] Иначе не получится вызвать price
> Изменять придётся одно место.
```

## Найди ошибку

```lua run
local count = 5

local function reset()
    count = 0
end

reset()
print(count)
```

```text output
0
```

Функция изменила внешнюю переменную. Если это не задумано, объяви внутри `local count`.

```fill lua-q-1253
Функция не должна менять внешний total. Что поставить в пропуск?
---
local total = 100
local function preview(price)
    [[local total|total|return total]] = price * 2
    return total
end
print(preview(5), total)
> `local` создаёт своё имя внутри функции. Без него присваивание изменит внешний `total`, а `return total =` не разбирается.
```

## Что запомнить

- `local` держит имя внутри блока.
- Без `local` меняется внешняя переменная.
- Маленькие функции проще проверять.
