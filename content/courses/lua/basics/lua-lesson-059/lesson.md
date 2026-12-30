# Переполнение и пределы

Узнаем, где кончаются целые и что происходит за ними.

## Архив Горизонта

Счётчик оборотов турбины однажды стал отрицательным.

```lua run
print(math.maxinteger)
print(math.maxinteger + 1 == math.mininteger)
```

```text output
9223372036854775807
true
```

Целое в Lua 5.4 занимает 64 бита. За `math.maxinteger` счёт идёт по кругу и переходит к `math.mininteger` без ошибки.

```quiz lua-q-086
Что произойдёт при math.maxinteger + 1?
- [x] Значение перейдёт к наименьшему целому
- [ ] Ошибка переполнения
- [ ] Число станет дробным
> Целые переполняются молча.
```

## Проверить до сложения

```lua run
local function safe_add(a, b)
    if b > 0 and a > math.maxinteger - b then
        return nil
    end
    return a + b
end

print(safe_add(1, 2), safe_add(math.maxinteger, 1))
```

```text output
3	nil
```

Сравнивают `a` с `maxinteger - b`, а не считают `a + b` и потом проверяют: переполнение уже случилось бы.

```quiz lua-q-087
Почему проверяют a > math.maxinteger - b, а не a + b > math.maxinteger?
- [x] Сумма переполнится раньше проверки
- [ ] Так короче
- [ ] Сложение запрещено
> Проверка должна быть до операции.
```

## Найди ошибку

```lua run
local total = math.maxinteger
total = total + 1
print(total < 0)
```

```text output
true
```

Счётчик ушёл в минус без предупреждения. Ограничь его или проверяй перед сложением.

```bug lua-q-1593
Проверка на переполнение никогда не срабатывает. Какая строка опоздала?
---
local function add(a, b)
    local sum = a + b <-
    if sum > math.maxinteger then
        return nil
    end
    return sum
end
print(add(math.maxinteger, 1))
> Сумма уже ушла в минус, а целое больше `maxinteger` не бывает. Сравнивать нужно до сложения: `a > math.maxinteger - b`.
```

```work
Числа в играх на терпение
В кликерах счёт уходит за пределы целого, и очки становятся отрицательными. Поэтому хранят дробным или парой «число и степень». Предел легко вспомнить: `math.maxinteger`, девятнадцать цифр.
```

## Что запомнить

- Целые имеют предел.
- Переполнение не даёт ошибки.
- Проверяют до операции.
