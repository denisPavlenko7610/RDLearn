# Данные на границе

Проверим всё, что приходит от сценария в программу и обратно.

## Архив Горизонта

Сценарий вернул цену строкой «пять», и касса посчитала ноль.

```lua run
local function host_price(script)
    local value = script()
    if type(value) ~= "number" or value < 0 then
        return "отклонено"
    end
    return value
end

print(host_price(function() return 5 end))
print(host_price(function() return "пять" end))
```

```text output
5
отклонено
```

Хост проверяет тип и границы результата. Сценарий писал другой человек, поэтому ему не доверяют вслепую.

```quiz lua-q-064
Почему результат сценария проверяют?
- [x] Он может быть не того типа или вне границ
- [ ] Lua не умеет возвращать числа
- [ ] Хост не может читать значения
> Всё, что пришло извне, проверяют.
```

## Что передавать внутрь

```lua run
local function run(script)
    local settings = {limit = 5}
    local copy = {limit = settings.limit}
    script(copy)
    print(settings.limit)
end

run(function(data)
    data.limit = 99
end)
```

```text output
5
```

Сценарию отдают копию: таблица передаётся по ссылке, и без копии он изменил бы настройки хоста.

```quiz lua-q-065
Зачем передавать сценарию копию?
- [x] Чтобы он не изменил данные хоста
- [ ] Чтобы он работал быстрее
- [ ] Таблицы нельзя передавать как есть
> Таблица передаётся по ссылке.
```

## Найди ошибку

```lua run
local settings = {limit = 5}
local function script(data)
    data.limit = 99
end

script(settings)
print(settings.limit)
```

```text output
99
```

Настройки изменены сценарием. Передавай копию нужных полей.

```bug lua-q-1483
Сценарий испортил настройки хоста. Какая строка это позволила?
---
local settings = {limit = 5, names = {"A", "B"}}
local copy = {
    limit = settings.limit,
    names = settings.names, <-
}
table.insert(copy.names, "C")
print(#settings.names)
> Число скопировалось, а вложенная таблица осталась общей. Её тоже нужно собрать заново.
```

## Что запомнить

- Результат проверяют по типу и границам.
- Внутрь отдают копию.
- Сценарию не доверяют вслепую.
