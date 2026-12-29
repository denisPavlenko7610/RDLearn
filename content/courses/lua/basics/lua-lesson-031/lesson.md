# Функции в таблице

Соберём связанные функции под одним именем.

## Архив Горизонта

`price`, `price2` и `price_new` лежали рядом, и Сэм не помнил, какую из них звать.

```lua run
local shop = {}

function shop.price(weight)
    return 10 + weight
end

function shop.label(weight)
    return "цена " .. shop.price(weight)
end

print(shop.label(3))
```

```text output
цена 13
```

Функция может быть значением поля таблицы. Запись `function shop.price` то же самое, что `shop.price = function`. Так появляется группа функций с общим именем.

```quiz lua-q-030
Что такое shop.price?
- [x] Функция, лежащая в поле таблицы shop
- [ ] Глобальная функция price
- [ ] Строка
> Поле таблицы может хранить функцию.
```

## Модуль как таблица

```lua run
local temperature = {}

temperature.unit = "°C"

function temperature.show(value)
    return value .. " " .. temperature.unit
end

print(temperature.show(21))
```

```text output
21 °C
```

Модулем называют группу функций и данных, решающих одну задачу. В Lua это обычная таблица.

```quiz lua-q-031
Из чего делают модуль в Lua?
- [x] Из обычной таблицы с функциями и данными
- [ ] Из особого ключевого слова module
- [ ] Только из отдельного файла
> Отдельного вида значения для модулей нет.
```

## Найди ошибку

```lua run crash
local shop = {}
function shop.price(weight)
    return 10 + weight
end

print(price(3))
```

Без `shop.` имя `price` неизвестно. Вызывай `shop.price(3)`.

```pairs lua-q-1313
Соедини запись и её смысл.
shop.price = функция как значение, без вызова
shop.price(3) = вызов функции с аргументом
shop["price"](3) = тот же вызов, но имя поля дано строкой
price(3) = вызов другого имени, которого здесь нет
> Модуль — обычная таблица, поэтому с ним работают все способы обращения к полям.
```

## Что запомнить

- Функции можно хранить в полях.
- Группа функций — модуль.
- Вызывают через имя таблицы.
