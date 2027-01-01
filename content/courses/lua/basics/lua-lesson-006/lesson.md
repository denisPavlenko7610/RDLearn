# Сложение и вычитание

## Архив Горизонта

Мира сверяет журнал склада. Новая партия увеличивает запас, а выданная уменьшает его.

## Привезли и выдали

```lua run
local boxes = 7
print(boxes + 3)
print(boxes - 2)
```

```text output
10
5
```

Знак `+` складывает числа, а `-` вычитает правое число из левого. В примере обе команды берут исходное значение `boxes`. Чтобы сохранить итог расчёта, присвой его переменной.

```quiz lua-q-906
boxes = 7. После print(boxes + 3) чему равно boxes?
- [x] 7
- [ ] 10
- [ ] 3
> Выражение вычисляет новое число, переменная не меняется без присваивания.
```

```compare lua
local n = 4
print(n + 5)
print(n - 1)
=== python
n = 4
print(n + 5)
print(n - 1)
> В Lua область видимости имени задаёт local.
=== javascript typescript
let n = 4;
console.log(n + 5);
console.log(n - 1);
> В Lua вместо let перед именем ставят local.
=== java
int n = 4;
System.out.println(n + 5);
System.out.println(n - 1);
> В Lua для локального числа вместо int пишут local.
=== csharp
int n = 4;
Console.WriteLine(n + 5);
Console.WriteLine(n - 1);
> В Lua для локального числа вместо int пишут local.
=== cpp
int n = 4;
std::cout << n + 5 << "\n";
std::cout << n - 1 << "\n";
> В Lua для локального числа вместо int пишут local.
=== c
int n = 4;
printf("%d\n", n + 5);
printf("%d\n", n - 1);
> В Lua для локального числа вместо int пишут local.
=== php
$n = 4;
echo $n + 5, PHP_EOL;
echo $n - 1, PHP_EOL;
> В Lua знак доллара перед n не нужен.
=== go
n := 4
fmt.Println(n + 5)
fmt.Println(n - 1)
> В Lua имя объявляют через local вместо :=.
=== kotlin
var n = 4
println(n + 5)
println(n - 1)
> В Lua для изменяемой переменной используют local вместо var.
=== swift
var n = 4
print(n + 5)
print(n - 1)
> В Lua для изменяемой переменной используют local вместо var.
=== rust
let mut n = 4;
println!("{}", n + 5);
println!("{}", n - 1);
> В Lua local допускает изменение значения, но здесь присваивания после объявления нет.
```

```work
Прибавить короче нельзя
В обычном Lua нет `+=`, пишут `count = count + 1`. В Luau, на котором делают игры Roblox, он есть. Скопировал строчку оттуда, и обычный Lua ругается. Это не ты ошибся, это два диалекта.
```
