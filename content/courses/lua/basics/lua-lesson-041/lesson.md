# Событие и обработчик

Свяжем происшествие с функцией, которая на него отвечает.

## Архив Горизонта

Дельта опрашивала датчики в огромном `if`, и каждый новый сигнал приходилось вписывать в середину.

```lua run
local handlers = {}

handlers.alarm = function(value)
    print("тревога", value)
end

local function emit(name, value)
    handlers[name](value)
end

emit("alarm", 9)
```

```text output
тревога	9
```

Событие — то, что произошло, например «alarm». Обработчик — функция, которую вызывают на это событие. Таблица `handlers` связывает имя с функцией.

```quiz lua-q-050
Что такое обработчик события?
- [x] Функция, вызываемая, когда событие произошло
- [ ] Название события
- [ ] Номер строки с ошибкой
> Событие — повод, обработчик — ответ на него.
```

## Неизвестное событие

```lua run
local handlers = {
    door = function() print("дверь") end,
}

local function emit(name)
    local handler = handlers[name]
    if handler then
        handler()
    else
        print("нет обработчика:", name)
    end
end

emit("door")
emit("smoke")
```

```text output
дверь
нет обработчика:	smoke
```

Перед вызовом проверяют, есть ли функция. Иначе неизвестное имя остановит программу.

```quiz lua-q-051
Что будет при вызове handlers["x"](), если такого ключа нет?
- [x] Ошибка: вызов nil
- [ ] Ничего
- [ ] Вызовется первый обработчик
> Отсутствующий ключ даёт nil.
```

## Найди ошибку

```lua run crash
local handlers = {}
handlers["open"]()
```

Обработчика нет, а его всё равно вызывают. Проверь `handlers[name]` перед вызовом.

```fill lua-q-1413
Что вписать, чтобы обработчик не вызвался прямо сейчас?
---
local handlers = {}
local function beep()
    print("бип")
end
handlers.alarm = [[beep|beep()|"beep"]]
handlers.alarm()
> Со скобками функция сработает сразу, а в таблицу попадёт её результат, то есть `nil`. Строка вообще не вызывается.
```

```compare lua
local alarm = print
alarm(7)
=== python
alarm = print
alarm(7)
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== javascript
const alarm = console.log;
alarm(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== typescript
const alarm = console.log;
alarm(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== java
java.util.function.IntConsumer alarm = System.out::println;
alarm.accept(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== csharp
Action<int> alarm = Console.WriteLine;
alarm(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== cpp
auto alarm = [](int n) { std::cout << n << "\n"; };
alarm(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== c
int (*alarm)(int) = putchar;
alarm('7');
putchar('\n');
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== php
$alarm = function ($n) { echo $n, PHP_EOL; };
$alarm(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== go
alarm := func(n int) { fmt.Println(n) }
alarm(7)
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== kotlin
val alarm = { n: Int -> println(n) }
alarm(7)
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== swift
let alarm = { (n: Int) in print(n) }
alarm(7)
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
=== rust
let alarm = |n: i32| println!("{}", n);
alarm(7);
> В Lua имя alarm хранит саму функцию print. Скобки нужны только при передаче сигнала 7.
```

```work
Сердце любой игры
Нажали, столкнулись, купили: игра состоит из событий. В Roblox пишут `part.Touched:Connect(...)`, в LÖVE заполняют `love.keypressed`. И забывают одно: отписаться, когда предмет исчез.
```

## Что запомнить

- Событие — повод, обработчик — функция-ответ.
- Таблица связывает имя и функцию.
- Неизвестное имя проверяют.
