# Несколько веток: elseif

Научим программу выбирать один ответ из нескольких.

## Архив Горизонта

Рен сортирует сигналы насосов. На «норма» и «тревога» код уже был, а предупреждение терялось.

```lua run
local pressure = 7
if pressure > 8 then
    print("тревога")
elseif pressure > 5 then
    print("внимание")
else
    print("норма")
end
```

```text output
внимание
```

Условия проверяются сверху вниз, выполняется первая подходящая ветка, остальные пропускаются. `elseif` пишется слитно, а весь блок закрывается одним `end`.

```quiz lua-q-001
Что напечатает блок при pressure = 9?
- [x] тревога
- [ ] тревога и внимание
- [ ] норма
> Выполняется только первая подходящая ветка, хотя 9 больше и пяти, и восьми.
```

## Порядок условий

```lua run
local value = 10
if value > 5 then
    print("больше пяти")
elseif value > 8 then
    print("больше восьми")
end
```

```text output
больше пяти
```

Вторая ветка никогда не сработает: всё, что больше восьми, уже попало в первую. Сначала пиши самое строгое условие.

## Найди ошибку

```lua run broken
local level = 3
if level > 2 then
    print("высокий")
else if level > 1 then
    print("средний")
end
```

Здесь `else if` записано раздельно: открылся новый `if`, которому нужен свой `end`, и программа не разбирается. Напиши `elseif` слитно.

```order lua-q-1163
Расставь ветки так, чтобы сработала каждая.
1. if weight > 100 then print("кран")
2. elseif weight > 20 then print("тележка")
3. elseif weight > 5 then print("двое")
4. else print("руки") end
> Условия идут от самого строгого к самому мягкому, а `else` собирает остальное.
```

```compare lua
local n = 4
if n > 5 then print(3)
elseif n > 2 then print(2)
else print(1) end
=== python
n = 4
if n > 5: print(3)
elif n > 2: print(2)
else: print(1)
> Вместо elif в Lua пишут elseif. Один end закрывает всю цепочку.
=== javascript typescript
let n = 4;
if (n > 5) { console.log(3); }
else if (n > 2) { console.log(2); }
else { console.log(1); }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== java
int n = 4;
if (n > 5) { System.out.println(3); }
else if (n > 2) { System.out.println(2); }
else { System.out.println(1); }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== csharp
int n = 4;
if (n > 5) { Console.WriteLine(3); }
else if (n > 2) { Console.WriteLine(2); }
else { Console.WriteLine(1); }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== cpp
int n = 4;
if (n > 5) { std::cout << 3 << "\n"; }
else if (n > 2) { std::cout << 2 << "\n"; }
else { std::cout << 1 << "\n"; }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== c
int n = 4;
if (n > 5) { printf("%d\n", 3); }
else if (n > 2) { printf("%d\n", 2); }
else { printf("%d\n", 1); }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== php
$n = 4;
if ($n > 5) { echo 3, PHP_EOL; }
elseif ($n > 2) { echo 2, PHP_EOL; }
else { echo 1, PHP_EOL; }
> Написание elseif совпадает. В Lua после каждой проверки ставят then.
=== go
n := 4
if n > 5 { fmt.Println(3) } else if n > 2 { fmt.Println(2) } else { fmt.Println(1) }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== kotlin
var n = 4
if (n > 5) { println(3) }
else if (n > 2) { println(2) }
else { println(1) }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== swift
var n = 4
if n > 5 { print(3) } else if n > 2 { print(2) } else { print(1) }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
=== rust
let mut n = 4;
if n > 5 { println!("{}", 3); } else if n > 2 { println!("{}", 2); } else { println!("{}", 1); }
> В Lua elseif пишется слитно. Вся цепочка заканчивается одним end.
```

```work
Лестница или таблица
Три ветки читаются хорошо, на десятой ищут пальцем по экрану. Если каждая сравнивает одно и то же имя, их меняют на таблицу «имя → что делать». В настройках игр так устроены почти все команды.
```

## Что запомнить

- Выполняется первая подходящая ветка.
- `elseif` пишется слитно.
- Строгие условия идут первыми.
