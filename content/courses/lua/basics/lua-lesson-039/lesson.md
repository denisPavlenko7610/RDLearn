# Свои проверки

Напишем маленькие тесты, чтобы поломка сразу называла себя.

## Архив Горизонта

Иона поправила округление и проверила один пример. Сломался соседний.

```lua run
local function price(weight)
    if weight <= 0 then
        return 0
    end
    return 10 + weight * 2
end

local cases = {{0, 0}, {1, 12}, {5, 20}}
for _, case in ipairs(cases) do
    assert(price(case[1]) == case[2], "вес " .. case[1])
end
print("все случаи прошли")
```

```text output
все случаи прошли
```

Тест — код, который вызывает функцию с известным входом и сравнивает с ожидаемым. Список случаев легко дополнять. Границы (ноль, минимум) проверяют обязательно.

```quiz lua-q-046
Какой случай чаще всего забывают?
- [x] Граничный: ноль или пустой список
- [ ] Самый обычный
- [ ] Случай с большим числом строк кода
> Ошибки прячутся на границах.
```

## Считать провалы

```lua run
local function double(x)
    return x + x
end

local failed = 0
for _, case in ipairs({{2, 4}, {0, 0}, {3, 7}}) do
    if double(case[1]) ~= case[2] then
        failed = failed + 1
    end
end
print("провалов:", failed)
```

```text output
провалов:	1
```

`assert` останавливается на первом провале. Счётчик покажет все сразу. Здесь неверно само ожидание: удвоенная тройка — шесть.

```quiz lua-q-047
Если тест не прошёл, всегда ли виновата функция?
- [x] Нет, неверным может быть и ожидаемое значение
- [ ] Да
- [ ] Только если тестов больше одного
> Проверь и то, и другое.
```

## Найди ошибку

```lua run
local function half(x)
    return x // 2
end

assert(half(4) == half(4))
print("тест прошёл")
```

```text output
тест прошёл
```

Функцию сравнивают саму с собой, такой тест ничего не проверяет. Ожидаемое число пиши руками: `== 2`.

```pairs lua-q-1393
Для скидки «10% от 1000 рублей» подбери случай и причину его проверить.
999 = последнее значение без скидки
1000 = граница, скидка уже есть
0 = пустая покупка
-5 = невозможный вход
> Четырёх случаев достаточно. Ещё десять чисел между 1000 и 5000 ничего нового не проверят.
```

```compare lua
local function twice(n) return n * 2 end
assert(twice(0) == 0, "zero")
assert(twice(3) == 6, "three")
print("pass")
=== python
def twice(n): return n * 2
assert twice(0) == 0, "zero"
assert twice(3) == 6, "three"
print("pass")
> В Python с ключом -O проверки assert пропускаются. В Lua assert остаётся вызовом функции.
=== javascript
const twice = n => n * 2;
if (twice(0) !== 0) throw new Error("zero");
if (twice(3) !== 6) throw new Error("three");
console.log("pass");
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== typescript
const twice = (n: number) => n * 2;
if (twice(0) !== 0) throw new Error("zero");
if (twice(3) !== 6) throw new Error("three");
console.log("pass");
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== java
java.util.function.IntUnaryOperator twice = n -> n * 2;
if (twice.applyAsInt(0) != 0) throw new AssertionError("zero");
if (twice.applyAsInt(3) != 6) throw new AssertionError("three");
System.out.println("pass");
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== csharp
static int Twice(int n) => n * 2;
if (Twice(0) != 0) throw new Exception("zero");
if (Twice(3) != 6) throw new Exception("three");
Console.WriteLine("pass");
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== cpp
auto twice = [](int n) { return n * 2; };
assert(twice(0) == 0 && "zero");
assert(twice(3) == 6 && "three");
std::cout << "pass\n";
> При определённом NDEBUG проверки assert исчезнут. В Lua assert остаётся обычным вызовом функции.
=== c
int twice(int n) { return n * 2; }
assert(twice(0) == 0 && "zero");
assert(twice(3) == 6 && "three");
puts("pass");
> При определённом NDEBUG проверки assert исчезнут. В Lua assert остаётся обычным вызовом функции.
=== php
$twice = fn($n) => $n * 2;
if ($twice(0) !== 0) throw new Exception("zero");
if ($twice(3) !== 6) throw new Exception("three");
echo "pass", PHP_EOL;
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== go
twice := func(n int) int { return n * 2 }
if twice(0) != 0 { panic("zero") }
if twice(3) != 6 { panic("three") }
fmt.Println("pass")
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== kotlin
fun twice(n: Int) = n * 2
check(twice(0) == 0) { "zero" }
check(twice(3) == 6) { "three" }
println("pass")
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== swift
func twice(_ n: Int) -> Int { n * 2 }
precondition(twice(0) == 0, "zero")
precondition(twice(3) == 6, "three")
print("pass")
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
=== rust
fn twice(n: i32) -> i32 { n * 2 }
assert_eq!(twice(0), 0, "zero");
assert_eq!(twice(3), 6, "three");
println!("pass");
> В Lua assert получает условие и подпись случая. При сбое подпись подскажет, какой вход проверялся.
```

```work
Десять строк вместо библиотеки
Чтобы начать проверять, фреймворк не нужен: таблица «вход, ожидали» и цикл. Когда проверок станет сто, переходят на `busted`. Важно не чем, а то, что запускаешь их после каждой правки.
```

## Что запомнить

- Ожидаемое значение пишут заранее.
- Проверяют границы.
- Тест не должен повторять код функции.
