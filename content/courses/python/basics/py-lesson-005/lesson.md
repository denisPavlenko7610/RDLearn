# Сравнения и bool

Ты запишешь правило «можно или нельзя» выражением.

## Архив Горизонта

Дверь в серверную открывают по трём условиям, и каждый помнит их по-своему. Кай просит записать правило кодом.

## Сравнение даёт True или False

```python run
level = 3
print(level >= 3)
print(level == 5)
print(level != 5)
```

```text output
True
False
True
```

`=` присваивает, `==` сравнивает.

## and, or, not

```python run
has_key = True
level = 2
alarm = False
print(has_key and level >= 3)
print(has_key or level >= 3)
print(not alarm)
```

```text output
False
True
True
```

`and` требует обе стороны, `or` — хотя бы одну.

```quiz py-q-009
Когда `a or b` даёт False?
- [x] Когда обе части False
- [ ] Когда хотя бы одна False
- [ ] Когда обе True
> `or` хватает одной истинной части.
```

```predict py-q-010
Что выведет программа?
---
x = 7
print(x > 5 and x < 10)
print(5 < x < 7)
= True
= False
> Python позволяет цепочки сравнений.
```

## Сломай и почини

В знаке сравнения перепутан порядок символов. Исправь его.

```python run broken
level = 3
print(level => 3)
```

## Что запомнить

- Сравнение даёт `True` или `False`.
- `and`, `or`, `not` соединяют условия.
- `>=`, а не `=>`.

Подробнее: [булевы операции](https://docs.python.org/3/builtins/stdtypes.html#boolean-operations-and-or-not).
