# Имена и коллизии

Избежим ситуации, когда два кусочка кода незаметно делят одно имя.

## Архив Горизонта

Два автора назвали свою переменную `total`. Один из них получал чужие суммы.

```lua run
total = 100

local function report()
    total = 5
end

report()
print(total)
```

```text output
5
```

Без `local` имя становится глобальным: одно на всю программу. Функция переписала чужое значение.

```quiz lua-q-036
Что происходит при присваивании без local?
- [x] Меняется глобальная переменная
- [ ] Всегда создаётся новая локальная
- [ ] Возникает ошибка
> Поэтому почти всё объявляют через local.
```

## Всё под своим именем

```lua run
local pumps = {total = 3}
local boxes = {total = 40}

print(pumps.total, boxes.total)
```

```text output
3	40
```

Одинаковые имена полей не мешают друг другу: они живут в разных таблицах. Это пространство имён.

```quiz lua-q-037
Почему pumps.total и boxes.total не конфликтуют?
- [x] Это поля разных таблиц
- [ ] Lua переименовывает одно из них
- [ ] Числа не могут конфликтовать
> Таблица отделяет имена друг от друга.
```

## Найди ошибку

```lua run
local function area(w, h)
    result = w * h
    return result
end

area(2, 3)
print(result)
```

```text output
6
```

Переменная `result` утекла наружу. Напиши `local result`, и снаружи будет `nil`.

```bug lua-q-1343
После вызова report пропала внешняя переменная name. Какая строка её испортила?
---
name = "Дельта"
local function report(value)
    local text = "итог " .. value
    name = text <-
    return text
end
print(report(5), name)
> У `text` есть `local`, а у `name` нет: присваивание ушло в глобальную переменную.
```

```compare lua
local left, right = {}, {}
left.code = 3
right.code = 6
print(left.code + right.code)
=== python
left, right = {"code": 3}, {"code": 6}
print(left["code"] + right["code"])
> В Lua точка сокращает доступ по строковому ключу. У каждой таблицы своё значение code.
=== javascript
const left = {code: 3}, right = {code: 6};
console.log(left.code + right.code);
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== typescript
const left = {code: 3}, right = {code: 6};
console.log(left.code + right.code);
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== java
record Tag(int code) {}
Tag left = new Tag(3), right = new Tag(6);
System.out.println(left.code() + right.code());
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== csharp
var left = new { code = 3 };
var right = new { code = 6 };
Console.WriteLine(left.code + right.code);
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== cpp
struct Tag { int code; };
Tag left{3}, right{6};
std::cout << left.code + right.code << "\n";
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== c
struct Tag { int code; };
struct Tag left = {3}, right = {6};
printf("%d\n", left.code + right.code);
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== php
$left = ["code" => 3];
$right = ["code" => 6];
echo $left["code"] + $right["code"], PHP_EOL;
> В Lua точка сокращает доступ по строковому ключу. У каждой таблицы своё значение code.
=== go
type Tag struct{ code int }
left, right := Tag{3}, Tag{6}
fmt.Println(left.code + right.code)
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== kotlin
data class Tag(val code: Int)
val left = Tag(3)
val right = Tag(6)
println(left.code + right.code)
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== swift
struct Tag { let code: Int }
let left = Tag(code: 3), right = Tag(code: 6)
print(left.code + right.code)
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
=== rust
struct Tag { code: i32 }
let left = Tag { code: 3 };
let right = Tag { code: 6 };
println!("{}", left.code + right.code);
> В Lua одинаковые имена полей не мешают друг другу, пока left и right указывают на разные таблицы.
```

```work
Дополнения мешают друг другу
В игру поставили два дополнения, оба завели глобальную `data`, и одно сломало другое. Поэтому в мире модов всё своё держат в одной таблице с заметным именем. У World of Warcraft это правило вежливости.
```

## Что запомнить

- Пиши `local` почти всегда.
- Глобальные имена общие для всех.
- Таблица отделяет имена.
