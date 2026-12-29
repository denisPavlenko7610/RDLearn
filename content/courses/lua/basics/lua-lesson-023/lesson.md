# Возврат значения

Пусть функция не печатает, а отдаёт результат тому, кто её вызвал.

## Архив Горизонта

Функция Марка печатала площадь, а дальше её нужно было сложить с другой. Складывать было нечего.

```lua run
local function area(width, height)
    return width * height
end

local first = area(2, 3)
local second = area(4, 1)
print(first + second)
```

```text output
10
```

`return` завершает функцию и отдаёт значение. Печатать или складывать решает вызывающий код. Без `return` функция ничего не возвращает.

```quiz lua-q-014
Чем return отличается от print?
- [x] return отдаёт значение вызвавшему коду, print только выводит на экран
- [ ] Они одинаковы
- [ ] return печатает в журнал
> Напечатанное нельзя использовать в расчётах.
```

## Ранний выход

```lua run
local function price(weight)
    if weight <= 0 then
        return 0
    end
    return 10 + weight
end

print(price(-2), price(5))
```

```text output
0	15
```

После `return` остальные строки функции не выполняются. Ранний выход убирает лишние `else`.

```quiz lua-q-015
Что выполнится после return внутри if?
- [x] Ничего в этой функции
- [ ] Остаток функции
- [ ] Вся программа остановится
> return выходит только из текущей функции.
```

## Найди ошибку

```lua run
local function double(x)
    print(x * 2)
end

local y = double(4)
print(y)
```

```text output
8
nil
```

Функция напечатала число, но не вернула его, поэтому `y` пуст. Замени `print` на `return`.

```bug lua-q-1233
Программа падает на сложении с nil. Какая строка виновата?
---
local function area(w, h)
    local result = w * h <-
end
local first = area(2, 3)
print(first + 1)
> Функция посчитала площадь и никому её не отдала. Вместо `local result =` нужно `return`.
```

## Что запомнить

- `return` отдаёт значение.
- Без `return` результата нет.
- Ранний `return` упрощает условия.
