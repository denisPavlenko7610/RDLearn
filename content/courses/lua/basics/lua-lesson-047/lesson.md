# API хоста

Хост открывает сценарию набор функций. Угадывать их имена бесполезно, а вот проверить можно.

## Архив Горизонта

Сценарий двери вызывал `open_all`, которой станция никогда не имела.

```lua run
local station = {
    door_open = function(name)
        print("открыта дверь " .. name)
    end,
}

station.door_open("A1")
```

```text output
открыта дверь A1
```

API — набор функций, которые хост открывает сценарию. Здесь это таблица `station`. Сценарий знает только имя и аргументы, а не то, что внутри.

```quiz lua-q-062
Что такое API хоста?
- [x] Функции, которые хост даёт сценарию
- [ ] Файл с настройками
- [ ] Любая функция Lua
> Сценарий пользуется тем, что открыли.
```

## Проверить наличие

```lua run
local api = {beep = function() print("бип") end}

local function call(name)
    if type(api[name]) == "function" then
        api[name]()
    else
        print("нет функции " .. name)
    end
end

call("beep")
call("flash")
```

```text output
бип
нет функции flash
```

`type` называет вид значения. Проверка перед вызовом спасает, когда версия хоста старее сценария.

```quiz lua-q-063
Что вернёт type(api.flash), если поля нет?
- [x] "nil"
- [ ] "function"
- [ ] Ошибку
> Отсутствующее значение имеет тип nil.
```

## Найди ошибку

```lua run crash
local station = {door_open = function() end}
station.doorOpen("A1")
```

Имя отличается: `door_open` и `doorOpen` — разные поля. Сверяйся с описанием API.

```fill lua-q-1473
Хост старый, и функции flash в нём может не быть. Какое условие верное?
---
if [[type(api.flash) == "function"|api.flash()|type(api.flash) == function]] then
    api.flash()
end
> `type` возвращает строку, поэтому `"function"` пишут в кавычках. Вызов прямо в условии упал бы на отсутствующей функции.
```

```compare lua
local station = {}
if type(station.open) ~= "function" then
    print("missing")
end
=== python
station = {}
if not callable(station.get("open")):
    print("missing")
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== javascript
const station = {};
if (typeof station.open !== "function") console.log("missing");
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== typescript
const station: { open?: () => void } = {};
if (typeof station.open !== "function") console.log("missing");
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== java
var station = new java.util.HashMap<String, Runnable>();
if (station.get("open") == null) System.out.println("missing");
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== csharp
var station = new Dictionary<string, Action>();
if (!station.TryGetValue("open", out var open) || open is null)
    Console.WriteLine("missing");
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== cpp
void (*openDoor)() = nullptr;
if (!openDoor) std::cout << "missing\n";
> Здесь для функции выделено отдельное место. В Lua отсутствующему обработчику соответствует nil при чтении поля таблицы.
=== c
void (*openDoor)(void) = NULL;
if (!openDoor) puts("missing");
> Здесь для функции выделено отдельное место. В Lua отсутствующему обработчику соответствует nil при чтении поля таблицы.
=== php
$station = [];
if (!is_callable($station["open"] ?? null)) echo "missing", PHP_EOL;
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== go
station := map[string]func(){}
if station["open"] == nil { fmt.Println("missing") }
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== kotlin
val station = emptyMap<String, () -> Unit>()
if (station["open"] == null) println("missing")
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== swift
let station: [String: () -> Void] = [:]
if station["open"] == nil { print("missing") }
> В Lua чтение отсутствующего поля даёт nil. Проверка типа отсечёт и случай, когда под именем open лежит строка.
=== rust
let open_door: Option<fn()> = None;
if open_door.is_none() { println!("missing"); }
> Здесь для функции выделено отдельное место. В Lua отсутствующему обработчику соответствует nil при чтении поля таблицы.
```

```work
Документация это список умений
В новом движке первым делом открывают не учебник, а список функций. И смотрят, с какой версии каждая появилась. Для модов проверяют на месте: `if type(open_all) == "function" then`.
```

## Что запомнить

- API — то, что открыл хост.
- Имена должны совпадать точно.
- Проверяй наличие функции, если версии разные.
