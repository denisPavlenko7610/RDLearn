# Что видно снаружи

Отделим то, чем можно пользоваться, от внутренних деталей.

## Архив Горизонта

Кто-то вызвал внутреннюю «подгонку» склада напрямую и сломал счёт.

```lua run
local function make_counter()
    local count = 0
    local api = {}

    function api.add()
        count = count + 1
    end

    function api.value()
        return count
    end

    return api
end

local counter = make_counter()
counter.add()
counter.add()
print(counter.value(), counter.count)
```

```text output
2	nil
```

`count` — локальная переменная внутри функции. Снаружи виден только то, что положили в `api`. Это называется интерфейс.

```quiz lua-q-032
Почему counter.count равен nil?
- [x] Переменную count не клали в таблицу api
- [ ] Её стёрла программа
- [ ] count нельзя читать из таблицы
> Локальные имена остаются внутри.
```

## Каждый вызов свой

```lua run
local function make_counter()
    local count = 0
    return function()
        count = count + 1
        return count
    end
end

local a, b = make_counter(), make_counter()
print(a(), a(), b())
```

```text output
1	2	1
```

Каждый вызов `make_counter` создаёт свою `count`. Функция помнит переменную, рядом с которой была создана: это замыкание.

```quiz lua-q-033
Делят ли a и b одну переменную count?
- [x] Нет, у каждой своя
- [ ] Да, одна на всех
- [ ] Только если count глобальная
> Новый вызов — новые локальные переменные.
```

## Найди ошибку

```lua run
local api = {}
local secret = 5

api.secret = secret
api.secret = 99
print(secret, api.secret)
```

```text output
5	99
```

Поле получило копию числа, а не связь с переменной. Чтобы управлять переменной, дай функцию доступа.

```fill lua-q-1323
Какое поле отдать наружу, чтобы число нельзя было испортить?
---
local function make()
    local count = 0
    return {
        add = function() count = count + 1 end,
        value = [[function() return count end|count|function() count = 0 end]],
    }
end
> Просто `count` скопировал бы ноль и больше не менялся. Функция каждый раз читает свежее значение.
```

```compare lua
local function make()
    local n = 8
    return {read = function() return n end}
end
print(make().read())
=== python
def make():
    n = 8
    return {"read": lambda: n}
print(make()["read"]())
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== javascript
function make() {
    const n = 8;
    return {read: () => n};
}
console.log(make().read());
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== typescript
function make() {
    const n = 8;
    return {read: () => n};
}
console.log(make().read());
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== java
static class Meter {
    private final int n = 8;
    int read() { return n; }
}
System.out.println(new Meter().read());
> Java ограничивает доступ к полю через private. В Lua функция read помнит локальную n после выхода из make.
=== csharp
static Func<int> Make() {
    int n = 8;
    return () => n;
}
Console.WriteLine(Make()());
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== cpp
auto make() { int n = 8; return [n] { return n; }; }
std::cout << make()() << "\n";
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== c
int read_value(void) { static int n = 8; return n; }
printf("%d\n", read_value());
> В C статическая переменная общая для всех вызовов. В Lua каждый вызов make создаёт отдельную локальную n.
=== php
function make() {
    $n = 8;
    return ["read" => fn() => $n];
}
echo make()["read"](), PHP_EOL;
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== go
makeReader := func() func() int {
    n := 8
    return func() int { return n }
}
fmt.Println(makeReader()())
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== kotlin
fun make(): () -> Int {
    val n = 8
    return { n }
}
println(make()())
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== swift
func make() -> () -> Int {
    let n = 8
    return { n }
}
print(make()())
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
=== rust
fn make() -> impl Fn() -> i32 {
    let n = 8;
    move || n
}
println!("{}", make()());
> В Lua функция read помнит локальную n после завершения make. Снаружи доступ к значению даёт вызов read().
```

```work
Чем меньше видно, тем проще менять
Что лежит в `M`, тем кто-нибудь воспользуется. Поэтому внутренние функции оставляют `local`. Тогда их можно переписать за вечер и никого не предупреждать. В общей библиотеке это бережёт месяцы.
```

## Что запомнить

- Наружу отдают только то, что нужно.
- Локальные имена остаются внутри.
- Замыкание помнит свои переменные.
