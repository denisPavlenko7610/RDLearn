# Разбиение проекта

Разложим маленький проект на чтение, расчёт и вывод.

## Архив Горизонта

Одна функция читала датчики, считала и печатала. Изменить один только вывод было нельзя.

```lua run
local data = {}
function data.load()
    return {4, 9, 2}
end

local calc = {}
function calc.sum(list)
    local total = 0
    for _, value in ipairs(list) do
        total = total + value
    end
    return total
end

local view = {}
function view.show(total)
    print("итого " .. total)
end

view.show(calc.sum(data.load()))
```

```text output
итого 15
```

Три таблицы делают три дела. Каждую можно проверить и заменить отдельно. В настоящем проекте каждая часть лежит в своём файле и подключается через `require`; в этом уроке запуск идёт в одном файле.

```quiz lua-q-038
Зачем разделять расчёт и вывод?
- [x] Расчёт можно проверить без печати и поменять вывод отдельно
- [ ] Программа станет короче
- [ ] Иначе нельзя вызвать функцию
> Разные причины для изменения — разные части.
```

## Проверить расчёт отдельно

```lua run
local calc = {}
function calc.sum(list)
    local total = 0
    for _, value in ipairs(list) do
        total = total + value
    end
    return total
end

assert(calc.sum({}) == 0)
assert(calc.sum({1, 2}) == 3)
print("проверено")
```

```text output
проверено
```

`assert` молчит, если условие верно, и останавливает программу, если нет. Чистую функцию, которая только считает, проверять так проще всего.

```quiz lua-q-039
Что делает assert(false)?
- [x] Останавливает программу с ошибкой
- [ ] Ничего
- [ ] Возвращает false и идёт дальше
> assert нужен, чтобы ошибка не прошла молча.
```

## Найди ошибку

```lua run crash
local function sum(list)
    return list[1] + list[2]
end

assert(sum({1, 2, 3}) == 6, "не все числа учтены")
```

Функция складывает только первые два числа, и проверка это поймала. Пройди по всему списку.

```pairs lua-q-1353
Куда отнести каждую работу?
прочитать строку с датчика = загрузка данных
посчитать среднее = расчёт
округлить и добавить «°C» = вывод
решить, что 90 градусов — это тревога = правило
> Расчёт и правило не знают, откуда взялись числа и как их покажут.
```

```compare lua
local data, calc = {}, {}
function data.load() return 6 end
function calc.double(n) return n * 2 end
print(calc.double(data.load()))
=== python
def load(): return 6
def double(n): return n * 2
print(double(load()))
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== javascript
const data = {load: () => 6};
const calc = {double: n => n * 2};
console.log(calc.double(data.load()));
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== typescript
const data = {load: () => 6};
const calc = {double: (n: number) => n * 2};
console.log(calc.double(data.load()));
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== java
static int load() { return 6; }
static int twice(int n) { return n * 2; }
System.out.println(twice(load()));
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== csharp
static int Load() => 6;
static int Twice(int n) => n * 2;
Console.WriteLine(Twice(Load()));
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== cpp
int load() { return 6; }
int twice(int n) { return n * 2; }
std::cout << twice(load()) << "\n";
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== c
int load(void) { return 6; }
int twice(int n) { return n * 2; }
printf("%d\n", twice(load()));
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== php
function loadValue() { return 6; }
function twice($n) { return $n * 2; }
echo twice(loadValue()), PHP_EOL;
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== go
load := func() int { return 6 }
twice := func(n int) int { return n * 2 }
fmt.Println(twice(load()))
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== kotlin
fun load() = 6
fun twice(n: Int) = n * 2
println(twice(load()))
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== swift
func load() -> Int { 6 }
func twice(_ n: Int) -> Int { n * 2 }
print(twice(load()))
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
=== rust
fn load() -> i32 { 6 }
fn twice(n: i32) -> i32 { n * 2 }
println!("{}", twice(load()));
> В Lua имена data и calc показывают, где искать каждую функцию. Для проверки расчёта можно передать число прямо в calc.double.
```

```work
Игра и правила отдельно
Урон, цены и опыт считают обычные функции, которые ничего не знают о движке. Их запускают в терминале, без игры, за миллисекунды. А всё, что рисует и играет звук, лежит рядом тонким слоем.
```

## Что запомнить

- Части проекта делают по одному делу.
- Расчёт отделяют от вывода.
- Проверяй расчёт через `assert`.
