# Зависимости

Пусть часть программы получает то, что ей нужно, извне, а не берёт сама.

## Архив Горизонта

Проверку ночного режима можно было провести только ночью: функция сама смотрела на часы.

```lua run
local function make_door(clock)
    local door = {}
    function door.mode()
        if clock() < 6 then
            return "ночь"
        end
        return "день"
    end
    return door
end

print(make_door(function() return 3 end).mode())
print(make_door(function() return 14 end).mode())
```

```text output
ночь
день
```

Функция `clock` передана параметром. Это зависимость: то, что нужно коду извне. Подставив свои часы, режим проверяют в любое время.

```quiz lua-q-034
Зачем передавать clock параметром?
- [x] Чтобы подставить в проверке нужное время
- [ ] Чтобы функция работала быстрее
- [ ] Без этого нельзя вернуть строку
> Настоящие часы в проверке не нужны.
```

## Зависимости между модулями

```lua run
local math_tools = {}
function math_tools.double(x)
    return x * 2
end

local report = {}
function report.make(tools, value)
    return "итог " .. tools.double(value)
end

print(report.make(math_tools, 4))
```

```text output
итог 8
```

`report` не знает, откуда взялся `double`. Зависит он только от обещания: у `tools` есть такая функция.

```quiz lua-q-035
Что нужно report от переданной таблицы?
- [x] Функция double
- [ ] Особое имя таблицы
- [ ] Ничего
> Подойдёт любая таблица с такой функцией.
```

## Найди ошибку

```lua run crash
local report = {}
function report.make(tools, value)
    return tools.double(value)
end

print(report.make({}, 4))
```

Пустая таблица не дала `double`, вызов `nil` падает. Передавай таблицу с нужной функцией или проверяй её.

```pairs lua-q-1333
Соедини скрытую зависимость и то, что передать параметром.
функция смотрит на текущее время = функция, возвращающая время
функция сама печатает через print = функция вывода
функция читает общую таблицу prices = таблица с ценами
> Всё, что функция берёт сама, в проверке не подменить. Всё, что ей дали, — можно.
```

```compare lua
local function next_id(read) return read() + 1 end
print(next_id(function() return 4 end))
=== python
def next_id(read): return read() + 1
print(next_id(lambda: 4))
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== javascript
function nextId(read) { return read() + 1; }
console.log(nextId(() => 4));
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== typescript
function nextId(read: () => number) { return read() + 1; }
console.log(nextId(() => 4));
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== java
static int nextId(java.util.function.IntSupplier read) { return read.getAsInt() + 1; }
System.out.println(nextId(() -> 4));
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== csharp
static int NextId(Func<int> read) => read() + 1;
Console.WriteLine(NextId(() => 4));
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== cpp
int nextId(int (*read)()) { return read() + 1; }
std::cout << nextId([] { return 4; }) << "\n";
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== c
int sample(void) { return 4; }
int next_id(int (*read)(void)) { return read() + 1; }
printf("%d\n", next_id(sample));
> В C передаётся указатель на sample. В Lua можно передать безымянную функцию прямо в месте вызова.
=== php
function nextId(callable $read) { return $read() + 1; }
echo nextId(fn() => 4), PHP_EOL;
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== go
nextID := func(read func() int) int { return read() + 1 }
fmt.Println(nextID(func() int { return 4 }))
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== kotlin
fun nextId(read: () -> Int) = read() + 1
println(nextId { 4 })
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== swift
func nextID(_ read: () -> Int) -> Int { read() + 1 }
print(nextID { 4 })
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
=== rust
fn next_id(read: fn() -> i32) -> i32 { read() + 1 }
println!("{}", next_id(|| 4));
> В Lua функцию передают как обычное значение. Скобки в read() запускают её только внутри расчёта.
```

```work
Часы и случай передают снаружи
Сундук с наградой раз в сутки проверяют не сутки, а секунду: функции дают своё время. То же с кубиком: в тесте он всегда выдаёт шесть. Один лишний параметр, и проверить можно что угодно.
```

## Что запомнить

- Зависимости передают параметрами.
- Так код легко проверить.
- Договариваются о функциях, а не об именах таблиц.
