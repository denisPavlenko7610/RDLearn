# Округление

## Архив Горизонта

Сэм готовит сводку. Для отчёта нужен целый нижний предел, а для закупки — целое число единиц, которое покроет расход.

## Вверх или вниз

```lua run
print(math.floor(3.2))
print(math.ceil(3.2))
```

```text output
3
4
```

Функция `math.floor` возвращает ближайшее целое снизу, а `math.ceil` — ближайшее целое сверху. Целое значение остаётся прежним. Для отрицательных чисел направление сохраняется. Например, округление вниз от −3,2 даёт −4.

```quiz lua-q-910
Что вернёт math.ceil(2.1)?
- [x] 3
- [ ] 2
- [ ] 2.1
> ceil берёт ближайшее целое сверху.
```

```compare lua
print(math.floor(-1.2))
print(math.ceil(-1.2))
=== python
import math
print(math.floor(-1.2))
print(math.ceil(-1.2))
> В Lua таблица math уже доступна. Для −1,2 вниз означает −2, вверх означает −1.
=== javascript typescript
console.log(Math.floor(-1.2));
console.log(Math.ceil(-1.2));
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== java
System.out.println(Math.floor(-1.2));
System.out.println(Math.ceil(-1.2));
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== csharp
Console.WriteLine(Math.Floor(-1.2));
Console.WriteLine(Math.Ceiling(-1.2));
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== cpp
std::cout << std::floor(-1.2) << "\n";
std::cout << std::ceil(-1.2) << "\n";
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== c
printf("%d\n", (int)floor(-1.2));
printf("%d\n", (int)ceil(-1.2));
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== php
echo floor(-1.2), PHP_EOL;
echo ceil(-1.2), PHP_EOL;
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== go
fmt.Println(math.Floor(-1.2))
fmt.Println(math.Ceil(-1.2))
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== kotlin
println(kotlin.math.floor(-1.2))
println(kotlin.math.ceil(-1.2))
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== swift
print((-1.2).rounded(.down))
print((-1.2).rounded(.up))
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
=== rust
println!("{}", (-1.2_f64).floor());
println!("{}", (-1.2_f64).ceil());
> В Lua для обеих границ есть функции math.floor и math.ceil. Для −1,2 верхняя граница равна −1.
```

```work
Кому выгодно округление
Урон вниз, цену вверх, и игроки это заметят. Правило решает не программист, но спрашивает именно он. И округляют один раз, в самом конце: округлять каждый шаг значит копить ошибку.
```
