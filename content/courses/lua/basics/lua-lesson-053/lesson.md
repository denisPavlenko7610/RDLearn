# Общие upvalue

Пусть две функции делят одну переменную — и ничего другого.

## Архив Горизонта

Запас деталей меняли и списанием, и приёмкой, а третья часть кода «подправляла» его напрямую.

```lua run
local function make_stock()
    local amount = 0
    local function add(n)
        amount = amount + n
    end
    local function get()
        return amount
    end
    return add, get
end

local add, get = make_stock()
add(5)
add(-2)
print(get())
```

```text output
3
```

Переменная, которую функция берёт снаружи, называется upvalue. Обе функции видят одну и ту же `amount`, а больше никто не может до неё дотянуться.

```quiz lua-q-074
Что такое upvalue?
- [x] Внешняя локальная переменная, которую использует функция
- [ ] Значение, возвращаемое функцией
- [ ] Глобальная таблица
> Это связь функции с окружающей переменной.
```

## Разные вызовы — разные переменные

```lua run
local function make_stock()
    local amount = 0
    return function(n)
        amount = amount + n
        return amount
    end
end

local a, b = make_stock(), make_stock()
a(10)
print(a(0), b(0))
```

```text output
10	0
```

Каждый вызов `make_stock` создаёт новую `amount`, поэтому `a` и `b` не влияют друг на друга.

```quiz lua-q-075
Что напечатает b(0), если менялся только a?
- [x] 0
- [ ] 10
- [ ] nil
> У b своя переменная.
```

## Найди ошибку

```lua run
local amount = 0
local function make_add()
    amount = 0
    return function(n) amount = amount + n return amount end
end

local first = make_add()
first(5)
local second = make_add()
print(first(0))
```

```text output
0
```

Обе функции делят одну внешнюю `amount`, и создание второй обнулило первую. Объяви `local amount` внутри `make_add`.

## Что запомнить

- Upvalue — связь с внешней переменной.
- Функции из одной заготовки делят её между собой.
- Новое состояние — новая локальная переменная.
