# Потоковый разбор

Разберём текст, который приходит кусками.

## Архив Горизонта

Сообщения по радио приходили рваными: «насо», потом «с готов\nшлюз».

```lua run
local buffer = ""

local function feed(chunk)
    buffer = buffer .. chunk
    local lines = {}
    while true do
        local line, rest = string.match(buffer, "^([^\n]*)\n(.*)$")
        if not line then break end
        table.insert(lines, line)
        buffer = rest
    end
    return lines
end

print(#feed("насо"))
local ready = feed("с готов\nшлю")
print(ready[1])
print(buffer)
```

```text output
0
насос готов
шлю
```

Поток приходит частями, а строка готова, только когда пришёл перевод строки. Незавершённый хвост остаётся в буфере до следующего куска.

```quiz lua-q-180
Что делать с неполной строкой?
- [x] Оставить в буфере до продолжения
- [ ] Обработать как есть
- [ ] Выбросить
> Она ещё не дошла целиком.
```

## Ограничить буфер

```lua run
local function push(buffer, chunk, limit)
    buffer = buffer .. chunk
    if #buffer > limit then
        return nil, "слишком длинная строка"
    end
    return buffer
end

print(push("ab", "cd", 10))
print(push("ab", "cdefgh", 5))
```

```text output
abcd
nil	слишком длинная строка
```

Если отправитель никогда не пришлёт перевод строки, буфер растёт без конца. Нужен предел.

```quiz lua-q-181
Зачем предел на буфер?
- [x] Чтобы память не росла бесконечно
- [ ] Чтобы разбор шёл быстрее
- [ ] Чтобы убрать переводы строк
> Чужой поток тебе не подчиняется.
```

## Найди ошибку

```lua run
local function lines(text)
    local result = {}
    for line in string.gmatch(text, "([^\n]+)\n") do
        table.insert(result, line)
    end
    return #result
end

print(lines("a\nb"))
```

```text output
1
```

Последняя строка без перевода потерялась. Решай явно: это хвост для буфера или часть данных.

```predict lua-q-2063
Куски «a\nb», потом «c\n». Сколько строк готово и что напечатает программа?
---
local buffer, ready = "", {}
for _, chunk in ipairs({"a\nb", "c\n"}) do
    buffer = buffer .. chunk
    for line in string.gmatch(buffer, "([^\n]*)\n") do
        ready[#ready + 1] = line
    end
    buffer = string.match(buffer, "([^\n]*)$")
end
print(#ready, ready[2], #buffer)
= 2	bc	0
> Хвост «b» дождался продолжения и стал строкой «bc». После последнего перевода строки буфер пуст.
```

```work
Сеть режет как хочет
Отправили одно сообщение, пришло два куска, или два приклеились друг к другу. Поэтому каждому ставят конец или длину. И буфер ограничивают: иначе один недобрый гость пришлёт гигабайт без перевода строки.
```

## Что запомнить

- Строка готова по переводу строки.
- Хвост держат в буфере.
- У буфера есть предел.
