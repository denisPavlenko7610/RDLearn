# and, or и not

Соединим условия и поймём, какие значения Lua считает ложью.

## Архив Горизонта

Шлюз открывался, когда ключ есть «или» давление в норме. Должно было быть «и».

## Соединяем условия

```lua run
local has_key = true
local pressure_ok = false
print(has_key and pressure_ok)
print(has_key or pressure_ok)
print(not pressure_ok)
```

```text output
false
true
true
```

`and` требует оба условия, `or` — хотя бы одно, `not` переворачивает значение.

## Что считается ложью

```lua run
if 0 then print("ноль — истина") end
if "" then print("пустая строка — истина") end
if not nil then print("nil — ложь") end
```

```text output
ноль — истина
пустая строка — истина
nil — ложь
```

Ложных значений только два: `false` и `nil`. Ноль и пустая строка — истина, в отличие от многих языков.

```quiz lua-q-002
Какое из значений Lua считает ложным?
- [x] nil
- [ ] 0
- [ ] ""
> Ложны только nil и false.
```

## Значение по умолчанию

```lua run
local name = nil
local shown = name or "гость"
print(shown)
```

```text output
гость
```

`or` возвращает не обязательно `true`: он отдаёт первое истинное значение. Поэтому `name or "гость"` удобно даёт значение по умолчанию.

```quiz lua-q-003
Что даст выражение false or 7?
- [x] 7
- [ ] true
- [ ] false
> or возвращает второй операнд, когда первый ложен.
```

## Найди ошибку

```lua run
local count = 0
local shown = count or 10
print(shown)
```

```text output
0
```

Если нужно заменить и ноль, `or` не поможет: ноль истинен. Проверяй явно: `if count == 0 then`.

```predict lua-q-1173
Что вернут and и or, если справа и слева не только true и false?
---
print(nil or "запас")
print(0 or "запас")
print(false and 5)
print(3 and 5)
= запас
= 0
= false
= 5
> `or` отдаёт первое истинное значение, `and` — первое ложное, а если ложных нет, то последнее. Ноль для Lua истинен.
```

```compare lua
local n = 4
if n > 0 and not (n == 5 or n == 6) then
    print(n)
end
=== python
n = 4
if n > 0 and not (n == 5 or n == 6):
    print(n)
> Слова and, or и not совпадают. В Lua ноль и пустая строка считаются истинными.
=== javascript typescript
let n = 4;
if (n > 0 && !(n == 5 || n == 6)) {
    console.log(n);
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== java
int n = 4;
if (n > 0 && !(n == 5 || n == 6)) {
    System.out.println(n);
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== csharp
int n = 4;
if (n > 0 && !(n == 5 || n == 6)) {
    Console.WriteLine(n);
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== cpp
int n = 4;
if (n > 0 && !(n == 5 || n == 6)) {
    std::cout << n << "\n";
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== c
int n = 4;
if (n > 0 && !(n == 5 || n == 6)) {
    printf("%d\n", n);
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== php
$n = 4;
if ($n > 0 && !($n == 5 || $n == 6)) {
    echo $n, PHP_EOL;
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== go
n := 4
if n > 0 && !(n == 5 || n == 6) {
    fmt.Println(n)
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== kotlin
var n = 4
if (n > 0 && !(n == 5 || n == 6)) {
    println(n)
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== swift
var n = 4
if n > 0 && !(n == 5 || n == 6) {
    print(n)
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
=== rust
let mut n = 4;
if n > 0 && !(n == 5 || n == 6) {
    println!("{}", n);
}
> В Lua вместо &&, || и ! пишут and, or и not. Скобки здесь задают границы отрицания.
```

```work
Удобная запись с ямой
`name = name or "гость"` встретишь в каждом проекте. Яма открывается, когда значение может быть `false`: `sound = sound or true` включит звук тому, кто его выключил. Для флагов сравнивают с `nil`.
```

## Что запомнить

- Ложны только `nil` и `false`.
- `and` и `or` возвращают одно из значений.
- `a or b` — значение по умолчанию.
