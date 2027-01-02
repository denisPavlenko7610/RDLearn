# Обход с состоянием

Будем помнить, что уже было, пока идём по данным.

## Архив Горизонта

В потоке показаний нужно было найти три тревоги подряд, а считали все тревоги вообще.

```lua run
local readings = {9, 9, 3, 9, 9, 9}
local streak, found = 0, false
for _, value in ipairs(readings) do
    if value > 8 then
        streak = streak + 1
    else
        streak = 0
    end
    if streak == 3 then
        found = true
        break
    end
end
print(found)
```

```text output
true
```

Состояние — то, что мы переносим между шагами цикла. Здесь это длина текущей серии. Любой спокойный замер обнуляет её.

```quiz lua-q-102
Что должно сбрасывать серию?
- [x] Значение ниже порога
- [ ] Первый элемент
- [ ] Конец списка
> Серия идёт подряд.
```

## Максимум серии

```lua run
local readings = {1, 9, 9, 9, 1, 9}
local streak, best = 0, 0
for _, value in ipairs(readings) do
    streak = value > 8 and streak + 1 or 0
    if streak > best then best = streak end
end
print(best)
```

```text output
3
```

Кроме текущей серии хранят лучшую из увиденных.

```quiz lua-q-103
Зачем две переменные, streak и best?
- [x] Текущая серия и самая длинная — разные вещи
- [ ] Так цикл идёт быстрее
- [ ] Lua не умеет одной
> Текущая может обнулиться, лучшая остаётся.
```

## Найди ошибку

```lua run
local readings = {9, 9, 1, 9}
local count = 0
for _, value in ipairs(readings) do
    if value > 8 then
        count = count + 1
    end
end
print(count >= 3)
```

```text output
true
```

Три тревоги есть, но не подряд. Обнуляй счётчик на спокойном значении.

```bug lua-q-1673
Счёт идёт неверно: серия из трёх тревог превращается в шесть. Какая строка лишняя?
---
local readings = {9, 9, 9, 1}
local streak, total = 0, 0
for _, value in ipairs(readings) do
    streak = value > 8 and streak + 1 or 0
    total = total + streak <-
end
print(total)
> Серию складывают саму с собой: 1 + 2 + 3. Хранить нужно наибольшую длину: `if streak > best then best = streak end`.
```

```compare lua
if value > 8 then streak = streak + 1 else streak = 0 end
=== python
streak = streak + 1 if value > 8 else 0
> Шаг цикла по показаниям. Счётчик streak начинается с нуля перед циклом. Для 9, 3, 9 он принимает значения 1, 0, 1.
=== javascript typescript java csharp cpp c swift
streak = value > 8 ? streak + 1 : 0;
> Шаг цикла по показаниям. Счётчик streak начинается с нуля перед циклом. Для 9, 3, 9 он принимает значения 1, 0, 1.
=== php
$streak = $value > 8 ? $streak + 1 : 0;
> Шаг цикла по показаниям. Счётчик streak начинается с нуля перед циклом. Для 9, 3, 9 он принимает значения 1, 0, 1.
=== go
if value > 8 { streak++ } else { streak = 0 }
> Шаг цикла по показаниям. Счётчик streak начинается с нуля перед циклом. Для 9, 3, 9 он принимает значения 1, 0, 1.
=== kotlin rust
streak = if (value > 8) { streak + 1 } else { 0 };
> Шаг цикла по показаниям. Счётчик streak начинается с нуля перед циклом. Для 9, 3, 9 он принимает значения 1, 0, 1.
```

```work
Комбо и серии
Пять попаданий подряд, вход семь дней без пропуска, три одинаковых фишки в ряд: всё это один проход и счётчик, который обнуляют. Самое частое место ошибки последняя серия: список кончился, а её не проверили.
```

## Что запомнить

- Состояние переносится между шагами.
- Серию обнуляют при разрыве.
- Лучший результат хранят отдельно.
