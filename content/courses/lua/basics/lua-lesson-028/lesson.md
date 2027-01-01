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

```compare lua
local dock = {slots = 6}
dock.slots = 8
print(dock["slots"])
=== python
dock = {"slots": 6}
dock["slots"] = 8
print(dock["slots"])
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== javascript typescript
const dock = {slots: 6};
dock.slots = 8;
console.log(dock["slots"]);
> Обе записи доступа совпадают. При создании таблицы Lua между именем поля и значением ставят знак равенства.
=== java
var dock = new java.util.HashMap<String, Integer>();
dock.put("slots", 6);
dock.put("slots", 8);
System.out.println(dock.get("slots"));
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== csharp
var dock = new System.Collections.Generic.Dictionary<string, int>();
dock["slots"] = 6;
dock["slots"] = 8;
Console.WriteLine(dock["slots"]);
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== cpp
std::map<std::string, int> dock{{"slots", 6}};
dock["slots"] = 8;
std::cout << dock["slots"] << "\n";
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== c
struct Dock { int slots; };
struct Dock dock = {6};
dock.slots = 8;
printf("%d\n", dock.slots);
> В C поле задают при объявлении структуры. В Lua ключ slots можно добавить в таблицу в любой момент.
=== php
$dock = ["slots" => 6];
$dock["slots"] = 8;
echo $dock["slots"], PHP_EOL;
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== go
dock := map[string]int{"slots": 6}
dock["slots"] = 8
fmt.Println(dock["slots"])
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== kotlin
val dock = mutableMapOf("slots" to 6)
dock["slots"] = 8
println(dock["slots"])
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
=== swift
var dock = ["slots": 6]
dock["slots"] = 8
if let slots = dock["slots"] { print(slots) }
> Swift возвращает Optional. В Lua обе записи dock.slots и dock["slots"] читают один ключ.
=== rust
let mut dock = std::collections::HashMap::from([("slots", 6)]);
dock.insert("slots", 8);
println!("{}", dock["slots"]);
> В Lua список и словарь создают фигурными скобками. Для ключа "slots" запись dock.slots равносильна dock["slots"].
```

```work
Одна таблица на всё
Другие языки дают списки, словари и объекты, Lua одну таблицу. Поэтому договариваются: либо номера, либо имена, но не вместе в одной. Смешал, и половина данных не попала в сохранение: JSON так не умеет.
```

## Что запомнить

- `t.name` равно `t["name"]`.
- `t[key]` берёт ключ из переменной.
- Отсутствующее значение — `nil`.
