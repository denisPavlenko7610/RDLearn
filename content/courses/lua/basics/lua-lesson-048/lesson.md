# Данные на границе

Проверим всё, что приходит от сценария в программу и обратно.

## Архив Горизонта

Сценарий вернул цену строкой «пять», и касса посчитала ноль.

```lua run
local function host_price(script)
    local value = script()
    if type(value) ~= "number" or value < 0 then
        return "отклонено"
    end
    return value
end

print(host_price(function() return 5 end))
print(host_price(function() return "пять" end))
```

```text output
5
отклонено
```

Хост проверяет тип и границы результата. Сценарий писал другой человек, поэтому ему не доверяют вслепую.

```quiz lua-q-064
Почему результат сценария проверяют?
- [x] Он может быть не того типа или вне границ
- [ ] Lua не умеет возвращать числа
- [ ] Хост не может читать значения
> Всё, что пришло извне, проверяют.
```

## Что передавать внутрь

```lua run
local function run(script)
    local settings = {limit = 5}
    local copy = {limit = settings.limit}
    script(copy)
    print(settings.limit)
end

run(function(data)
    data.limit = 99
end)
```

```text output
5
```

Сценарию отдают копию: таблица передаётся по ссылке, и без копии он изменил бы настройки хоста.

```quiz lua-q-065
Зачем передавать сценарию копию?
- [x] Чтобы он не изменил данные хоста
- [ ] Чтобы он работал быстрее
- [ ] Таблицы нельзя передавать как есть
> Таблица передаётся по ссылке.
```

## Найди ошибку

```lua run
local settings = {limit = 5}
local function script(data)
    data.limit = 99
end

script(settings)
print(settings.limit)
```

```text output
99
```

Настройки изменены сценарием. Передавай копию нужных полей.

```bug lua-q-1483
Сценарий испортил настройки хоста. Какая строка это позволила?
---
local settings = {limit = 5, names = {"A", "B"}}
local copy = {
    limit = settings.limit,
    names = settings.names, <-
}
table.insert(copy.names, "C")
print(#settings.names)
> Число скопировалось, а вложенная таблица осталась общей. Её тоже нужно собрать заново.
```

```compare lua
local price = -2
if type(price) ~= "number" or price < 0 then
    print("reject")
end
=== python
price = -2
if type(price) not in (int, float) or price < 0:
    print("reject")
> При цене −2 срабатывает вторая проверка. Если вместо числа придёт строка, в Lua первая проверка остановит вычисление до сравнения с нулём.
=== javascript
const price = -2;
if (typeof price !== "number" || price < 0) console.log("reject");
> При цене −2 срабатывает вторая проверка. Если вместо числа придёт строка, в Lua первая проверка остановит вычисление до сравнения с нулём.
=== typescript
const price: unknown = -2;
if (typeof price !== "number" || price < 0) console.log("reject");
> При цене −2 срабатывает вторая проверка. Если вместо числа придёт строка, в Lua первая проверка остановит вычисление до сравнения с нулём.
=== java
Object price = -2;
if (!(price instanceof Number n) || n.doubleValue() < 0)
    System.out.println("reject");
> При цене −2 срабатывает вторая проверка. Если вместо числа придёт строка, в Lua первая проверка остановит вычисление до сравнения с нулём.
=== csharp
object price = -2;
if (price is not int n || n < 0) Console.WriteLine("reject");
> Здесь принимаются только неотрицательные целые указанного типа. В Lua проверка number пропустит и дробную цену.
=== cpp
int price = -2;
if (price < 0) std::cout << "reject\n";
> Тип уже гарантирует целое число, но допускает −2. В Lua перед проверкой знака нужно убедиться, что сценарий вернул число.
=== c
int price = -2;
if (price < 0) puts("reject");
> Тип уже гарантирует целое число, но допускает −2. В Lua перед проверкой знака нужно убедиться, что сценарий вернул число.
=== php
$price = -2;
if ((!is_int($price) && !is_float($price)) || $price < 0)
    echo "reject", PHP_EOL;
> При цене −2 срабатывает вторая проверка. Если вместо числа придёт строка, в Lua первая проверка остановит вычисление до сравнения с нулём.
=== go
var price any = -2
if n, ok := price.(int); !ok || n < 0 { fmt.Println("reject") }
> Здесь принимаются только неотрицательные целые указанного типа. В Lua проверка number пропустит и дробную цену.
=== kotlin
val price: Any = -2
if (price !is Int || price < 0) println("reject")
> Здесь принимаются только неотрицательные целые указанного типа. В Lua проверка number пропустит и дробную цену.
=== swift
let price: Any = -2
if let n = price as? Int, n >= 0 {
    print(n)
} else {
    print("reject")
}
> Здесь принимаются только неотрицательные целые указанного типа. В Lua проверка number пропустит и дробную цену.
=== rust
let price: i32 = -2;
if price < 0 { println!("reject"); }
> Тип уже гарантирует целое число, но допускает −2. В Lua перед проверкой знака нужно убедиться, что сценарий вернул число.
```

```work
Мод прислал ерунду
Чужой сценарий может вернуть что угодно: строку, `nil`, таблицу на гигабайт. Движок проверяет тип и границы, прежде чем поверить. Не прошло, берут значение по умолчанию и пишут в журнал имя мода.
```

## Что запомнить

- Результат проверяют по типу и границам.
- Внутрь отдают копию.
- Сценарию не доверяют вслепую.
