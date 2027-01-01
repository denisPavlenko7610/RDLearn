# pcall и xpcall

Поймаем ошибку и решим, что делать дальше.

## Архив Горизонта

Один сломанный датчик останавливал опрос всех двадцати.

```lua run
local ok, message = pcall(error, "датчик молчит")
print(ok)
print(message)
```

```text output
false
датчик молчит
```

`pcall` вызывает функцию и не даёт ошибке остановить программу. Первым возвращается `true` или `false`, затем результат или сообщение. К сообщению Lua может добавить место в коде.

```quiz lua-q-044
Что вернёт pcall, если функция отработала без ошибок?
- [x] true и результаты функции
- [ ] Только результаты
- [ ] false и nil
> Первое значение говорит, был ли успех.
```

## Ошибка на одном не останавливает всех

```lua run
local readings = {7, "?", 9}
for _, raw in ipairs(readings) do
    local ok = pcall(function()
        assert(type(raw) == "number", "не число")
        print("показание", raw)
    end)
    if not ok then
        print("пропущено")
    end
end
```

```text output
показание	7
пропущено
показание	9
```

Каждый элемент обрабатывается под своим `pcall`, поэтому плохой не мешает остальным. Но не глотай ошибку молча: запиши, что произошло.

```quiz lua-q-045
Почему плохо писать pcall и ничего не делать с ошибкой?
- [x] Проблема останется незамеченной
- [ ] Программа станет медленнее
- [ ] pcall запрещён без else
> Молчаливый сбой хуже громкого.
```

## Найди ошибку

```lua run
local ok, value = pcall(function() error("нет связи", 0) end)
if value then
    print("успех", value)
end
```

```text output
успех	нет связи
```

Вызов не удался, но `value` не пуст: в нём лежит сообщение об ошибке. Проверяй `ok`, а не `value`.

```order lua-q-1383
Что происходит при вызове pcall(read, "T1"), если внутри read случилась ошибка?
1. pcall вызывает read с аргументом "T1"
2. error внутри read прерывает её работу
3. pcall возвращает false и сообщение
4. программа проверяет первое значение
5. неудача записана, работа продолжается
> Функцию передают без скобок. `pcall(read("T1"))` вызвал бы её до защиты.
```

```compare lua
local ok, msg = pcall(error, "offline", 0)
if not ok then print(msg) end
print("next")
=== python
try:
    raise RuntimeError("offline")
except RuntimeError as e:
    print(e)
print("next")
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== javascript
try { throw new Error("offline"); }
catch (e) {
    if (!(e instanceof Error)) throw e;
    console.log(e.message); }
console.log("next");
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== typescript
try { throw new Error("offline"); }
catch (e) {
    if (!(e instanceof Error)) throw e;
    console.log(e.message); }
console.log("next");
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== java
try { throw new IllegalStateException("offline"); }
catch (IllegalStateException e) { System.out.println(e.getMessage()); }
System.out.println("next");
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== csharp
try { throw new InvalidOperationException("offline"); }
catch (InvalidOperationException e) { Console.WriteLine(e.Message); }
Console.WriteLine("next");
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== cpp
try { throw std::runtime_error("offline"); }
catch (const std::runtime_error& e) { std::cout << e.what() << "\n"; }
std::cout << "next\n";
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== c
const char *error = "offline";
if (error != NULL) puts(error);
puts("next");
> Здесь ошибка представлена значением. В Lua pcall превращает сбой вызванной функции в пару из признака неудачи и сообщения.
=== php
try { throw new RuntimeException("offline"); }
catch (RuntimeException $e) { echo $e->getMessage(), PHP_EOL; }
echo "next", PHP_EOL;
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== go
err := errors.New("offline")
if err != nil { fmt.Println(err) }
fmt.Println("next")
> Здесь ошибка представлена значением. В Lua pcall превращает сбой вызванной функции в пару из признака неудачи и сообщения.
=== kotlin
try { error("offline") }
catch (e: IllegalStateException) { println(e.message) }
println("next")
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== swift
enum Sensor: Error { case offline }
do { throw Sensor.offline }
catch { print(error) }
print("next")
> В Lua pcall сообщает об ошибке через первый результат. Ноль в конце передаётся функции error и убирает из сообщения место вызова.
=== rust
let result: Result<(), &str> = Err("offline");
if let Err(msg) = result { println!("{}", msg); }
println!("next");
> Здесь ошибка представлена значением. В Lua pcall превращает сбой вызванной функции в пару из признака неудачи и сообщения.
```

```work
Где без него нельзя
Сеть и хранилище в Roblox иногда отвечают ошибкой, и это нормально. Каждый вызов `GetAsync` оборачивают в `pcall`. А весь код подряд не оборачивают: он спрячет опечатки, и искать их будет игрок.
```

## Что запомнить

- `pcall` возвращает признак успеха первым.
- Проверяй именно его.
- Ошибку записывай, а не прячь.
