# Переменное число аргументов

Примем сколько угодно значений.

## Архив Горизонта

`sum2`, `sum3`, `sum4` — и пятый счётчик не поместился.

```lua run
local function sum(...)
    local total = 0
    for i = 1, select("#", ...) do
        total = total + (select(i, ...))
    end
    return total
end

print(sum(1, 2, 3))
print(sum())
```

```text output
6
0
```

`...` собирает все лишние аргументы. `select("#", ...)` говорит, сколько их, `select(i, ...)` даёт значения начиная с i-го; скобки оставляют только одно.

```quiz lua-q-112
Что делает select("#", ...)?
- [x] Возвращает число аргументов
- [ ] Возвращает последний
- [ ] Сортирует их
> # вместо номера — количество.
```

## Собрать в список

```lua run
local function join(...)
    local parts = {...}
    return table.concat(parts, ", ")
end

print(join("Кай", "Мира"))
```

```text output
Кай, Мира
```

`{...}` кладёт аргументы в таблицу. Если среди них есть `nil`, длина таблицы непредсказуема — тогда считают через `select`.

```quiz lua-q-113
Когда {...} может подвести?
- [x] Когда среди аргументов есть nil
- [ ] Когда аргументов больше двух
- [ ] Никогда
> Дырка ломает длину.
```

## Найди ошибку

```lua run
local function count(...)
    local list = {...}
    return #list
end

print(count(1, nil, 3) == select("#", 1, nil, 3))
```

```text output
true
```

Здесь повезло, но это не гарантия: `#` при дырках может дать и 1, и 3. Для надёжности считай `select("#", ...)`.

```predict lua-q-1723
Сколько аргументов видит функция?
---
local function count(...)
    return select("#", ...)
end
print(count())
print(count(nil))
print(count(1, nil, nil))
print(count(table.unpack({7, 8})))
= 0
= 1
= 3
= 2
> `select("#", ...)` честно считает и `nil`, а `table.unpack` превращает список в отдельные аргументы.
```

```compare lua
local function size(...) return select("#", ...) end
print(size(2, 5, 8))
=== python
def size(*values):
    return len(values)
print(size(2, 5, 8))
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== javascript
function size(...values) { return values.length; }
console.log(size(2, 5, 8));
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== typescript
function size(...values: number[]) { return values.length; }
console.log(size(2, 5, 8));
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== java
static int size(int... values) { return values.length; }
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== csharp
static int Size(params int[] values) => values.Length;
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== cpp
template<class... T>
constexpr auto size(T... values) { return sizeof...(values); }
> Число аргументов известно при компиляции. Оператор sizeof... считает элементы пакета.
=== c
int values[] = {2, 5, 8};
size_t count = sizeof values / sizeof values[0];
> В C многоточие само не сообщает число аргументов. Здесь считаем элементы массива до передачи в функцию, пока известен размер массива.
=== go
func size(values ...int) int { return len(values) }
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== kotlin
fun size(vararg values: Int) = values.size
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== swift
func size(_ values: Int...) -> Int { return values.count }
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== php
function size(...$values) { return count($values); }
> Вызов с числами 2, 5 и 8 даёт 3. В Lua select с символом # считает все позиции, даже если последняя содержит nil.
=== rust
fn size(values: &[i32]) -> usize { values.len() }
let count = size(&[2, 5, 8]);
> Функция получает один срез. Длина среза сообщает, сколько чисел передано.
```

```work
nil посередине
`#{...}` ошибается, если среди аргументов есть `nil`. Считают через `select("#", ...)` или `table.pack`. Ловушка вылезает в обёртках: передал дальше, а последний аргумент пропал.
```

## Что запомнить

- `...` — все остальные аргументы.
- `select("#", ...)` — их число.
- `nil` в аргументах ломает `#`.
