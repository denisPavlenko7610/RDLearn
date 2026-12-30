# Логические операции

Цель — собрать условие из нескольких проверок.

## Архив Горизонта

Один ключ потеряли на ночной смене. Вера сверяет, у кого осталось право открыть шкаф.

## Две проверки в одном правиле

```python run
badge = True
escort = False
blocked = False
print((badge or escort) and not blocked)
```

```text output
True
```

and требует обе верные части, or — хотя бы одну, not обращает булево значение. Без скобок сначала выполняется not, затем and, затем or. При коротком замыкании правая часть не проверяется, если ответ уже определён левой. Здесь обе части имеют тип bool; в общем случае and и or возвращают одно из исходных значений.

```quiz py-q-103
Что вернёт True or False?
- [x] True
- [ ] False
- [ ] Возникнет ошибка
> Для or достаточно одной верной части.
```

```compare python
ready = online and not muted
=== javascript typescript java csharp c cpp rust
ready = online && !muted;
> Python использует and и not вместо знаков.
=== go kotlin swift
ready = online && !muted
> Python использует and и not вместо знаков.
=== php
$ready = $online && !$muted;
> Python использует and и not, а имена переменных пишутся без знака доллара.
```

```fill py-q-104
Выбери пропущенную часть.
---
print(online [[and|or]] unlocked)
> Два обязательных условия соединяются через and.
```

## Найди ошибку

```python run
badge = True
escort = False
blocked = True
print(badge or escort and not blocked)
```

```text output
True
```

Запрет должен относиться и к пропуску, и к сопровождению. Объедини первые две проверки скобками.

```work
Дай условию имя
`if age >= 18 and has_card and not blocked` читают трижды. А `can_enter = …` и потом `if can_enter:` читают один раз. На ревью просят об этом чаще всего. И отладчик сразу показывает, чему равно имя.
```

## Что запомнить

- Скобки показывают, какие проверки образуют одно правило.
