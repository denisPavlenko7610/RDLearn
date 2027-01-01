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

```compare lua
local gate = {}
function gate.cost(n) return n + 2 end
print(gate.cost(5))
=== python
gate = {"cost": lambda n: n + 2}
print(gate["cost"](5))
> В Python функция лежит в словаре под строковым ключом. В Lua gate.cost и gate["cost"] читают одно поле.
=== javascript
const gate = {cost: n => n + 2};
console.log(gate.cost(5));
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== typescript
const gate = {cost: (n: number) => n + 2};
console.log(gate.cost(5));
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== java
static class Gate { static int cost(int n) { return n + 2; } }
System.out.println(Gate.cost(5));
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== csharp
var gate = new { cost = (Func<int, int>)(n => n + 2) };
Console.WriteLine(gate.cost(5));
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== cpp
namespace gate { int cost(int n) { return n + 2; } }
std::cout << gate::cost(5) << "\n";
> В C++ gate — пространство имён. В Lua gate — таблица, и функцию в ней можно заменить.
=== c
int cost(int n) { return n + 2; }
struct Gate { int (*cost)(int); };
struct Gate gate = {cost};
printf("%d\n", gate.cost(5));
> В C поле содержит указатель на функцию. В Lua функцию записывают в таблицу без описания типа.
=== php
$gate = ["cost" => fn($n) => $n + 2];
echo $gate["cost"](5), PHP_EOL;
> В PHP функция хранится под ключом массива. Для такого ключа Lua допускает короткую запись через точку.
=== go
gate := struct{ cost func(int) int }{func(n int) int { return n + 2 }}
fmt.Println(gate.cost(5))
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== kotlin
val gate = object { fun cost(n: Int) = n + 2 }
println(gate.cost(5))
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== swift
enum Gate { static func cost(_ n: Int) -> Int { n + 2 } }
print(Gate.cost(5))
> В Lua запись function gate.cost создаёт функцию прямо в поле таблицы. Тип параметра объявлять не нужно.
=== rust
mod gate { pub fn cost(n: i32) -> i32 { n + 2 } }
println!("{}", gate::cost(5));
> В Rust pub открывает функцию модуля. В Lua достаточно положить её в поле доступной таблицы.
```

```work
Так устроены все библиотеки
Файл создаёт таблицу `M`, складывает в неё функции и в конце пишет `return M`. Увидишь это в каждом проекте. Имена `price2` и `price_new` лечатся в Git: старая версия хранится там, а не рядом.
```

## Что запомнить

- Функции можно хранить в полях.
- Группа функций — модуль.
- Вызывают через имя таблицы.
