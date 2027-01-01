# Замыкания

Пусть функция помнит переменные места, где она была создана.

## Архив Горизонта

Марку нужен был счётчик для каждой двери, а глобальная переменная была одна.

```lua run
local function counter()
    local n = 0
    return function()
        n = n + 1
        return n
    end
end

local door = counter()
print(door(), door(), door())
```

```text output
1	2	3
```

Замыкание — функция вместе с переменными, которые она взяла из окружающего кода. `n` не исчезла после возврата из `counter`: на неё ссылается внутренняя функция.

```quiz lua-q-072
Почему n не пропадает после завершения counter()?
- [x] Её использует возвращённая функция
- [ ] Она глобальная
- [ ] Lua копирует значение в print
> Переменная живёт, пока на неё кто-то ссылается.
```

## Настройка при создании

```lua run
local function make_fee(rate)
    return function(weight)
        return weight * rate
    end
end

local cheap, costly = make_fee(1), make_fee(5)
print(cheap(10), costly(10))
```

```text output
10	50
```

Одна заготовка даёт разные функции: каждая запомнила свою `rate`.

```quiz lua-q-073
Чему равно costly(2)?
- [x] 10
- [ ] 2
- [ ] 5
> Умножает на запомненную пятёрку.
```

## Найди ошибку

```lua run
local functions = {}
local i = 1
while i <= 3 do
    functions[i] = function() return i end
    i = i + 1
end
print(functions[1](), functions[3]())
```

```text output
4	4
```

Все функции смотрят на одну переменную `i`, а она уже равна 4. Объяви копию внутри тела: `local j = i`.

```fill lua-q-1523
Каждая кнопка должна помнить свой номер. Что поставить в тело цикла while?
---
local buttons, i = {}, 1
while i <= 3 do
    [[local number = i|number = i|local i = i + 1]]
    buttons[i] = function() return number end
    i = i + 1
end
> Глобальная `number` одна на всех, и кнопки запомнят последнее значение. В цикле `for` переменная на каждом шаге новая, там копия не нужна.
```

```compare lua
local n = 0
local function tick()
    n = n + 1
    return n
end
print(tick())
print(tick())
=== python
def counter():
    n = 0
    def tick():
        nonlocal n
        n += 1
        return n
    return tick
tick = counter()
print(tick())
print(tick())
> В Python nonlocal нужен для изменения переменной внешней функции. В Lua достаточно присвоить значение существующему имени без нового local.
=== javascript
let n = 0;
const tick = () => ++n;
console.log(tick());
console.log(tick());
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== typescript
let n = 0;
const tick = () => ++n;
console.log(tick());
console.log(tick());
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== java
int[] n = {0};
java.util.function.IntSupplier tick = () -> ++n[0];
System.out.println(tick.getAsInt());
System.out.println(tick.getAsInt());
> Лямбда захватывает ссылку на массив, меняется его элемент. В Lua можно менять саму захваченную переменную.
=== csharp
int n = 0;
Func<int> tick = () => ++n;
Console.WriteLine(tick());
Console.WriteLine(tick());
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== cpp
auto tick = [n = 0]() mutable { return ++n; };
std::cout << tick() << "\n";
std::cout << tick() << "\n";
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== c
int tick(int *n) { return ++*n; }

int main(void) {
    int n = 0;
    printf("%d\n", tick(&n));
    printf("%d\n", tick(&n));
}
> В C адрес общей переменной передаём при вызове явно. В Lua функция запоминает, к какой переменной обращается, при создании.
=== php
$n = 0;
$tick = function () use (&$n) { return ++$n; };
echo $tick(), PHP_EOL;
echo $tick(), PHP_EOL;
> Знак & в use связывает функцию с исходной переменной. В Lua такая связь возникает без отдельного объявления.
=== go
n := 0
tick := func() int {
    n++
    return n
}
fmt.Println(tick())
fmt.Println(tick())
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== kotlin
var n = 0
val tick = { ++n }
println(tick())
println(tick())
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== swift
var n = 0
let tick = { () -> Int in
    n += 1
    return n
}
print(tick())
print(tick())
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
=== rust
let mut n = 0;
let mut tick = || { n += 1; n };
println!("{}", tick());
println!("{}", tick());
> Функция создана один раз. Оба вызова меняют одну переменную n, поэтому после 1 счётчик выдаёт 2.
```

```work
Кнопки в цикле
Создаёшь десять кнопок в цикле, и каждая помнит свой номер: в Lua переменная цикла новая на каждом круге. В старом JavaScript все десять помнили последний. Это частый вопрос тем, кто знает оба языка.
```

## Что запомнить

- Замыкание помнит внешние переменные.
- Каждый вызов заготовки создаёт новое состояние.
- Функции в цикле могут делить одну переменную.
