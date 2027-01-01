# Объявление функций

Дадим повторяющемуся действию имя и будем вызывать его по нему.

## Архив Горизонта

Марк пять раз переписал одну и ту же проверку запаса и в третий раз ошибся в цифре.

```lua run
local function greet()
    print("смена началась")
end

greet()
greet()
```

```text output
смена началась
смена началась
```

Функция — именованный блок кода. `local function имя()` объявляет её, а `имя()` со скобками вызывает. Объявление само ничего не печатает.

```quiz lua-q-010
Что напечатает программа, где функция объявлена, но не вызвана?
- [x] Ничего
- [ ] Тело функции один раз
- [ ] Имя функции
> Код внутри выполняется только при вызове.
```

## Функция — это значение

```lua run
local function hello()
    print("привет")
end

local same = hello
same()
print(type(same))
```

```text output
привет
function
```

Функцию можно положить в переменную и передать дальше. Без скобок это сама функция, со скобками — вызов.

```quiz lua-q-011
Что такое hello без скобок?
- [x] Сама функция как значение
- [ ] Её результат
- [ ] Ошибка
> Скобки означают вызов.
```

## Найди ошибку

```lua run crash
greet()

local function greet()
    print("привет")
end
```

Локальная функция видна только после объявления, поэтому вызов сверху находит `nil`. Объяви функцию выше вызова.

```predict lua-q-1213
Функцию присвоили переменной. Что напечатает программа?
---
local function ping()
    print("пинг")
end
local again = ping
ping = nil
again()
print(ping)
= пинг
= nil
> `again` хранит саму функцию, и стирание имени `ping` ей не мешает. Имя и функция живут отдельно.
```

```compare lua
local function ping()
    print(8)
end
ping()
=== python
def ping():
    print(8)
ping()
> В Lua вместо def пишут local function. Конец функции отмечает end.
=== javascript
function ping() {
    console.log(8);
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тело закрывается словом end.
=== typescript
function ping(): void {
    console.log(8);
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тип void указывать не нужно.
=== java
static void ping() {
    System.out.println(8);
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тип void указывать не нужно.
=== csharp
static void ping() {
    Console.WriteLine(8);
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тип void указывать не нужно.
=== cpp
void ping() {
    std::cout << 8 << "\n";
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тип void указывать не нужно.
=== c
void ping(void) {
    printf("%d\n", 8);
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тип void указывать не нужно.
=== php
function ping() {
    echo 8, PHP_EOL;
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тело закрывается словом end.
=== go
func ping() {
    fmt.Println(8)
}
ping()
> В Lua local function задаёт имя в текущем блоке. Тело закрывается словом end.
=== kotlin
fun ping() {
    println(8)
}
ping()
> В Lua local function задаёт имя в текущем блоке. Тело закрывается словом end.
=== swift
func ping() {
    print(8)
}
ping()
> В Lua local function задаёт имя в текущем блоке. Тело закрывается словом end.
=== rust
fn ping() {
    println!("{}", 8);
}
ping();
> В Lua local function задаёт имя в текущем блоке. Тело закрывается словом end.
```

```work
Третья копия это знак
Два похожих куска терпят, на третьем делают функцию. Имя начинают с действия: `spawnEnemy`, `savePlayer`. Если в имени просится «и», внутри уже две функции.
```

## Что запомнить

- `local function` объявляет, скобки вызывают.
- Функция — тоже значение.
- Объявляют раньше, чем вызывают.
