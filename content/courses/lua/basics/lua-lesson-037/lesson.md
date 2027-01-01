# error и assert

Научим программу честно останавливаться, когда данные невозможны.

## Архив Горизонта

Давление записали как минус двадцать. Отчёт радостно сообщил, что всё в норме.

```lua run
local function check(pressure)
    if pressure < 0 then
        error("давление не бывает отрицательным")
    end
    return pressure
end

print(check(5))
```

```text output
5
```

`error` останавливает выполнение с твоим сообщением. Так плохие данные не уходят дальше молча.

```quiz lua-q-042
Что делает error("плохо")?
- [x] Останавливает выполнение с этим сообщением
- [ ] Печатает сообщение и продолжает
- [ ] Возвращает false
> Дальше по коду программа не идёт.
```

## assert

```lua run
local function half(number)
    assert(type(number) == "number", "нужно число")
    return number / 2
end

print(half(8))
```

```text output
4.0
```

`assert(условие, сообщение)` молчит, если условие истинно, и вызывает ошибку, если ложно. Обычно им проверяют то, что должно быть всегда верным.

```quiz lua-q-043
Что вернёт assert(5)?
- [x] 5, и ошибки не будет
- [ ] true
- [ ] Ошибку
> assert возвращает проверенное значение, когда оно истинно.
```

## Найди ошибку

```lua run crash
local function half(number)
    assert(type(number) == "number", "нужно число")
    return number / 2
end

print(half("8"))
```

Передали строку вместо числа. Преобразуй вход через `tonumber` до вызова.

```predict lua-q-1373
Проверка сработает на третьем вызове. Что успеет напечататься?
---
local function check(level)
    if level > 100 then
        error("уровень больше ста", 0)
    end
    print("принят", level)
end
print(pcall(check, 50))
print(pcall(check, 500))
= принят	50
= true
= false	уровень больше ста
> `pcall` ловит ошибку, поэтому программа живёт. О нём следующий урок. Ноль в `error` убирает из сообщения номер строки.
```

```compare lua
local n = 3
assert(n > 0, "count")
print(n)
=== python
n = 3
if n <= 0: raise ValueError("count")
print(n)
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== javascript
const n = 3;
if (n <= 0) throw new Error("count");
console.log(n);
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== typescript
const n = 3;
if (n <= 0) throw new Error("count");
console.log(n);
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== java
int n = 3;
if (n <= 0) throw new IllegalArgumentException("count");
System.out.println(n);
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== csharp
int n = 3;
if (n <= 0) throw new ArgumentException("count");
Console.WriteLine(n);
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== cpp
int n = 3;
if (n <= 0) throw std::invalid_argument("count");
std::cout << n << "\n";
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== c
int n = 3;
if (n <= 0) { puts("count"); return 1; }
printf("%d\n", n);
> В C возврат из main завершает программу с кодом ошибки. В Lua assert прерывает текущий вызов, и ошибку можно перехватить.
=== php
$n = 3;
if ($n <= 0) throw new InvalidArgumentException("count");
echo $n, PHP_EOL;
> В Lua assert проверяет условие успеха n > 0. Здесь проверяется противоположный случай, когда пора сообщить об ошибке.
=== go
n := 3
if n <= 0 { panic("count") }
fmt.Println(n)
> В Lua assert принимает условие успеха. Здесь panic вызывается при нарушении условия, для обычных ошибок Go чаще возвращает error.
=== kotlin
val n = 3
require(n > 0) { "count" }
println(n)
> Обе проверки получают условие успеха. В Lua сообщение передают вторым аргументом.
=== swift
let n = 3
precondition(n > 0, "count")
print(n)
> В Lua ошибку assert можно перехватить через pcall. Сбой precondition в Swift обычным catch не перехватить.
=== rust
let n = 3;
assert!(n > 0, "count");
println!("{}", n);
> В Rust assert! вызывает панику. В Lua assert при ложном условии вызывает ошибку с указанным текстом.
```

```work
assert на каждом входе
`local file = assert(io.open(path))`: одна строка, и вместо загадочного `nil` видно, какого файла нет. Для ошибок игрока он не годится: их показывают словами на экране. А для ошибок программиста лучше нет.
```

## Что запомнить

- `error` останавливает с сообщением.
- `assert` проверяет обязательное условие.
- Сообщение должно называть причину.
