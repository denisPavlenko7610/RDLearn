# Локальные имена и декомпозиция

Разделим программу на небольшие части и не дадим именам мешать друг другу.

## Архив Горизонта

Общая переменная `total` у Веры менялась в трёх местах, и никто не знал, какое из них врёт.

```lua run
local total = 100

local function add(a, b)
    local total = a + b
    return total
end

print(add(2, 3), total)
```

```text output
5	100
```

`local` внутри функции создаёт своё имя. Внешняя `total` не изменилась. Без `local` присваивание меняет переменную снаружи.

```quiz lua-q-018
Что напечатает внешний total после вызова add?
- [x] Прежнее значение
- [ ] Сумму из функции
- [ ] nil
> Внутренняя переменная своя.
```

## Маленькие функции

```lua run
local function valid(weight)
    return weight > 0
end

local function price(weight)
    return 10 + weight * 2
end

local function report(weight)
    if not valid(weight) then
        return "отклонено"
    end
    return "цена " .. price(weight)
end

print(report(3))
print(report(-1))
```

```text output
цена 16
отклонено
```

Декомпозиция — разбиение задачи на части: проверка, расчёт, сообщение. Каждую часть легко проверить отдельно.

```quiz lua-q-019
Зачем выносить проверку в valid?
- [x] Правило живёт в одном месте, и его легко проверить
- [ ] Программа сама станет быстрее
- [ ] Иначе не получится вызвать price
> Изменять придётся одно место.
```

## Найди ошибку

```lua run
local count = 5

local function reset()
    count = 0
end

reset()
print(count)
```

```text output
0
```

Функция изменила внешнюю переменную. Если это не задумано, объяви внутри `local count`.

```fill lua-q-1253
Функция не должна менять внешний total. Что поставить в пропуск?
---
local total = 100
local function preview(price)
    [[local total|total|return total]] = price * 2
    return total
end
print(preview(5), total)
> `local` создаёт своё имя внутри функции. Без него присваивание изменит внешний `total`, а `return total =` не разбирается.
```

```compare lua
local function step(n)
    local x = n + 1
    return x
end
print(step(step(3)))
=== python
def step(n):
    x = n + 1
    return x
print(step(step(3)))
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== javascript
function step(n) {
    const x = n + 1;
    return x;
}
console.log(step(step(3)));
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== typescript
function step(n: number): number {
    const x = n + 1;
    return x;
}
console.log(step(step(3)));
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== java
static int step(int n) {
    int x = n + 1;
    return x;
}
System.out.println(step(step(3)));
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== csharp
static int step(int n) {
    int x = n + 1;
    return x;
}
Console.WriteLine(step(step(3)));
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== cpp
int step(int n) {
    int x = n + 1;
    return x;
}
std::cout << step(step(3)) << "\n";
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== c
int step(int n) {
    int x = n + 1;
    return x;
}
printf("%d\n", step(step(3)));
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== php
function step($n) {
    $x = $n + 1;
    return $x;
}
echo step(step(3)), PHP_EOL;
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== go
func step(n int) int {
    x := n + 1
    return x
}
fmt.Println(step(step(3)))
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== kotlin
fun step(n: Int): Int {
    val x = n + 1
    return x
}
println(step(step(3)))
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== swift
func step(_ n: Int) -> Int {
    let x = n + 1
    return x
}
print(step(step(3)))
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
=== rust
fn step(n: i32) -> i32 {
    let x = n + 1;
    return x;
}
println!("{}", step(step(3)));
> В Lua переменную x объявляют через local. Внутренний вызов получает 3, а внешний работает уже с 4.
```

```work
Функция на один экран
Правило простое: видно целиком, не прокручивая. В движке Lua есть и настоящий предел, двести местных переменных на функцию, и огромные файлы игр в него упираются. Делят раньше, чем дойдёт до этого.
```

## Что запомнить

- `local` держит имя внутри блока.
- Без `local` меняется внешняя переменная.
- Маленькие функции проще проверять.
