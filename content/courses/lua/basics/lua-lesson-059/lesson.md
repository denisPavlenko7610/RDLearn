# Переполнение и пределы

Узнаем, где кончаются целые и что происходит за ними.

## Архив Горизонта

Счётчик оборотов турбины однажды стал отрицательным.

```lua run
print(math.maxinteger)
print(math.maxinteger + 1 == math.mininteger)
```

```text output
9223372036854775807
true
```

Целое в Lua 5.4 занимает 64 бита. За `math.maxinteger` счёт идёт по кругу и переходит к `math.mininteger` без ошибки.

```quiz lua-q-086
Что произойдёт при math.maxinteger + 1?
- [x] Значение перейдёт к наименьшему целому
- [ ] Ошибка переполнения
- [ ] Число станет дробным
> Целые переполняются молча.
```

## Проверить до сложения

```lua run
local function safe_add(a, b)
    if b > 0 and a > math.maxinteger - b then
        return nil
    end
    return a + b
end

print(safe_add(1, 2), safe_add(math.maxinteger, 1))
```

```text output
3	nil
```

Сравнивают `a` с `maxinteger - b`, а не считают `a + b` и потом проверяют: переполнение уже случилось бы.

```quiz lua-q-087
Почему проверяют a > math.maxinteger - b, а не a + b > math.maxinteger?
- [x] Сумма переполнится раньше проверки
- [ ] Так короче
- [ ] Сложение запрещено
> Проверка должна быть до операции.
```

## Найди ошибку

```lua run
local total = math.maxinteger
total = total + 1
print(total < 0)
```

```text output
true
```

Счётчик ушёл в минус без предупреждения. Ограничь его или проверяй перед сложением.

```bug lua-q-1593
Проверка на переполнение никогда не срабатывает. Какая строка опоздала?
---
local function add(a, b)
    local sum = a + b <-
    if sum > math.maxinteger then
        return nil
    end
    return sum
end
print(add(math.maxinteger, 1))
> Сумма уже ушла в минус, а целое больше `maxinteger` не бывает. Сравнивать нужно до сложения: `a > math.maxinteger - b`.
```

```compare lua
local n = math.maxinteger - 1
if n > math.maxinteger - 2 then print("limit") end
=== python
limit = 2**63 - 1
n = limit - 1
if n > limit - 2:
    print("limit")
> Целые Python могут расти дальше. Здесь предел задан вручную для обмена с системой, где целое со знаком занимает 64 бита. В Lua предел даёт math.maxinteger.
=== javascript
const n = Number.MAX_SAFE_INTEGER - 1;
if (n > Number.MAX_SAFE_INTEGER - 2) console.log("limit");
> MAX_SAFE_INTEGER ограничивает диапазон, где Number точно различает соседние целые. В Lua math.maxinteger задаёт предел самого целого типа.
=== typescript
const n = Number.MAX_SAFE_INTEGER - 1;
if (n > Number.MAX_SAFE_INTEGER - 2) console.log("limit");
> MAX_SAFE_INTEGER ограничивает диапазон, где Number точно различает соседние целые. В Lua math.maxinteger задаёт предел самого целого типа.
=== java
long n = Long.MAX_VALUE - 1;
if (n > Long.MAX_VALUE - 2) System.out.println("limit");
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== csharp
long n = long.MaxValue - 1;
if (n > long.MaxValue - 2) Console.WriteLine("limit");
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== cpp
auto limit = std::numeric_limits<long long>::max();
auto n = limit - 1;
if (n > limit - 2) std::cout << "limit\n";
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== c
long long n = LLONG_MAX - 1;
if (n > LLONG_MAX - 2) puts("limit");
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== php
$n = PHP_INT_MAX - 1;
if ($n > PHP_INT_MAX - 2) echo "limit", PHP_EOL;
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== go
var n int64 = math.MaxInt64 - 1
if n > math.MaxInt64 - 2 { fmt.Println("limit") }
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== kotlin
val n = Long.MAX_VALUE - 1
if (n > Long.MAX_VALUE - 2) println("limit")
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== swift
let n = Int.max - 1
if n > Int.max - 2 { print("limit") }
> До максимума осталась единица. Чтобы проверить, поместится ли прибавка 2, вычитаем её из предела и сравниваем до сложения.
=== rust
let n = i64::MAX - 1;
if n.checked_add(2).is_none() { println!("limit"); }
> В Rust checked_add вернёт None при переполнении. В Lua проверку для положительной прибавки 2 выполняем заранее, вычитая её из предела.
```

```work
Числа в играх на терпение
В кликерах счёт уходит за пределы целого, и очки становятся отрицательными. Поэтому хранят дробным или парой «число и степень». Предел легко вспомнить: `math.maxinteger`, девятнадцать цифр.
```

## Что запомнить

- Целые имеют предел.
- Переполнение не даёт ошибки.
- Проверяют до операции.
