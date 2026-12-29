# Конечный автомат

Опишем поведение как набор состояний и переходов.

## Архив Горизонта

Дверь открывалась, пока ещё не закрылась, потому что «открыта/закрыта» хранили двумя флагами.

```lua run
local next_state = {
    closed = {open = "opening"},
    opening = {done = "opened"},
    opened = {close = "closed"},
}

local state = "closed"
for _, event in ipairs({"open", "done", "close"}) do
    state = next_state[state][event] or state
    print(event, "->", state)
end
```

```text output
open	->	opening
done	->	opened
close	->	closed
```

Конечный автомат — это набор состояний и правил: из какого состояния по какому событию в какое перейти. Чего нет в таблице, то не меняет состояние.

```quiz lua-q-106
Что происходит с событием, которого нет для текущего состояния?
- [x] Состояние не меняется
- [ ] Программа падает
- [ ] Выбирается любое
> or state оставляет прежнее.
```

## Одно состояние вместо флагов

```lua run
local state = "closed"
local allowed = {closed = true, opening = true, opened = true}
print(allowed[state])
```

```text output
true
```

Одна переменная не даёт двух противоречивых значений сразу, в отличие от флагов `is_open` и `is_closed`.

```quiz lua-q-107
Чем одна переменная state лучше двух флагов?
- [x] Невозможны противоречивые сочетания
- [ ] Занимает меньше места на экране
- [ ] Работает быстрее всегда
> Из двух флагов можно получить «открыт и закрыт».
```

## Найди ошибку

```lua run crash
local next_state = {closed = {open = "opened"}}
local state = "opened"
state = next_state[state]["close"]
```

Для состояния `opened` строки нет, индексируется `nil`. Проверь, есть ли описание состояния.

## Что запомнить

- Автомат — состояния и переходы.
- Одно поле вместо нескольких флагов.
- Неизвестные переходы проверяют.
