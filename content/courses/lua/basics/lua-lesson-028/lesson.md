# Ключи и значения

Сохраним значения под именами, а не под номерами.

## Архив Горизонта

Лада помнила, что второй элемент — давление, пока кто-то не переставил список.

```lua run
local sensor = {name = "T1", value = 7}
print(sensor.name, sensor.value)
sensor.value = 9
print(sensor["value"])
```

```text output
T1	7
9
```

Ключом может быть строка. `sensor.name` — краткая запись для `sensor["name"]`. Неизвестный ключ даёт `nil`.

```quiz lua-q-024
Что вернёт sensor.unit, если такого ключа нет?
- [x] nil
- [ ] Ошибку
- [ ] Пустую строку
> Отсутствующее поле — это nil.
```

## Ключ из переменной

```lua run
local prices = {apple = 3, pear = 4}
local wanted = "pear"
print(prices[wanted])
print(prices.wanted)
```

```text output
4
nil
```

`prices[wanted]` берёт ключ из переменной. `prices.wanted` ищет поле с именем «wanted», поэтому это `nil`.

```quiz lua-q-025
Как прочитать поле, имя которого лежит в переменной key?
- [x] t[key]
- [ ] t.key
- [ ] t(key)
> Точка берёт имя буквально.
```

## Найди ошибку

```lua run crash
local stock = {}
print(stock.pumps + 1)
```

Ключа нет, значит `nil`, а складывать `nil` с числом нельзя. Подставь ноль: `(stock.pumps or 0) + 1`.

```predict lua-q-1283
Ключ «1» и ключ 1 — одно и то же?
---
local t = {}
t[1] = "число"
t["1"] = "строка"
t.name = "Кай"
t.name = nil
print(t[1], t["1"], t.name)
= число	строка	nil
> Число и строка — разные ключи. Запись `nil` удаляет ключ, и поле снова отсутствует.
```

## Что запомнить

- `t.name` равно `t["name"]`.
- `t[key]` берёт ключ из переменной.
- Отсутствующее значение — `nil`.
