# Общие upvalue

Пусть две функции делят одну переменную — и ничего другого.

## Архив Горизонта

Запас деталей меняли и списанием, и приёмкой, а третья часть кода «подправляла» его напрямую.

```lua run
local function make_stock()
    local amount = 0
    local function add(n)
        amount = amount + n
    end
    local function get()
        return amount
    end
    return add, get
end

local add, get = make_stock()
add(5)
add(-2)
print(get())
```

```text output
3
```

Переменная, которую функция берёт снаружи, называется **upvalue**. Обе функции видят одну и ту же `amount`, а больше никто не может до неё дотянуться.

```quiz lua-q-074
Что такое upvalue?
- [x] Внешняя локальная переменная, которую использует функция
- [ ] Значение, возвращаемое функцией
- [ ] Глобальная таблица
> Это связь функции с окружающей переменной.
```

## Разные вызовы — разные переменные

```lua run
local function make_stock()
    local amount = 0
    return function(n)
        amount = amount + n
        return amount
    end
end

local a, b = make_stock(), make_stock()
a(10)
print(a(0), b(0))
```

```text output
10	0
```

Каждый вызов `make_stock` создаёт новую `amount`, поэтому `a` и `b` не влияют друг на друга.

```quiz lua-q-075
Что напечатает b(0), если менялся только a?
- [x] 0
- [ ] 10
- [ ] nil
> У b своя переменная.
```

## Найди ошибку

```lua run
local amount = 0
local function make_add()
    amount = 0
    return function(n) amount = amount + n return amount end
end

local first = make_add()
first(5)
local second = make_add()
print(first(0))
```

```text output
0
```

Обе функции делят одну внешнюю `amount`, и создание второй обнулило первую. Объяви `local amount` внутри `make_add`.

```predict lua-q-1533
Две функции из одного вызова и одна из другого. Что напечатает программа?
---
local function make(start)
    local value = start
    return function(n) value = value + n end, function() return value end
end
local add, get = make(10)
local _, other = make(10)
add(5)
print(get(), other())
= 15	10
> `add` и `get` делят один `value`. Второй вызов `make` создал другой, и до него никто не дотронулся.
```

```compare lua
local stock = 0
local function add() stock = stock + 3 end
local function get() return stock end
add()
print(get())
=== python
def store():
    stock = 0
    def add():
        nonlocal stock
        stock += 3
    return add, lambda: stock
add, get = store()
add()
print(get())
> В Python nonlocal нужен для изменения переменной внешней функции. В Lua достаточно присвоить значение существующему имени без нового local.
=== javascript
let stock = 0;
const add = () => { stock += 3; };
const get = () => stock;
add();
console.log(get());
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== typescript
let stock = 0;
const add = () => { stock += 3; };
const get = () => stock;
add();
console.log(get());
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== java
int[] stock = {0};
Runnable add = () -> stock[0] += 3;
java.util.function.IntSupplier get = () -> stock[0];
add.run();
System.out.println(get.getAsInt());
> Лямбда захватывает ссылку на массив, меняется его элемент. В Lua можно менять саму захваченную переменную.
=== csharp
int stock = 0;
Action add = () => stock += 3;
Func<int> get = () => stock;
add();
Console.WriteLine(get());
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== cpp
int stock = 0;
auto add = [&stock] { stock += 3; };
auto get = [&stock] { return stock; };
add();
std::cout << get() << "\n";
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== c
void add(int *s) { *s += 3; }
int get(const int *s) { return *s; }

int main(void) {
    int stock = 0;
    add(&stock);
    printf("%d\n", get(&stock));
}
> В C адрес общей переменной передаём при вызове явно. В Lua функция запоминает, к какой переменной обращается, при создании.
=== php
$stock = 0;
$add = function () use (&$stock) { $stock += 3; };
$get = function () use (&$stock) { return $stock; };
$add();
echo $get(), PHP_EOL;
> Знак & в use связывает функцию с исходной переменной. В Lua такая связь возникает без отдельного объявления.
=== go
stock := 0
add := func() { stock += 3 }
get := func() int { return stock }
add()
fmt.Println(get())
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== kotlin
var stock = 0
val add = { stock += 3 }
val get = { stock }
add()
println(get())
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== swift
var stock = 0
let add = { stock += 3 }
let get = { stock }
add()
print(get())
> После add функция get читает 3. В Lua обе функции обращаются к одной внешней переменной stock.
=== rust
let stock = std::cell::Cell::new(0);
let add = || stock.set(stock.get() + 3);
let get = || stock.get();
add();
println!("{}", get());
> Cell позволяет двум замыканиям обращаться к одной ячейке. В Lua обе функции захватывают одну локальную переменную stock.
```

```work
Маленькая защита
Монеты игрока прячут в замыкании, а наружу дают `add` и `spend`. Случайно записать минус уже нельзя. От обманщика это не спасёт: в сетевой игре монеты считает только сервер.
```

## Что запомнить

- Upvalue — связь с внешней переменной.
- Функции из одной заготовки делят её между собой.
- Новое состояние — новая локальная переменная.
