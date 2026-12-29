# Включения коллекций

Цель — фильтровать записи и собирать коллекции одним выражением.

## Архив Горизонта

У Аравинда есть полный журнал симуляции. На табло нужны только завершённые наблюдения.

## Пример

```python run
marks = [0, 2, 4]
print([mark * 10 for mark in marks if mark > 0])
```

```text output
[20, 40]
```

Включение — выражение, которое строит коллекцию из элементов другой. for перебирает, if пропускает лишнее, выражение слева вычисляет результат. Форма {key: value for ...} создаёт словарь; при повторе ключа остаётся последнее значение. Для сложной обработки обычный цикл легче читать.

```quiz py-q-129
Когда вычисляется выражение слева?
- [x] После проверки if для элемента
- [ ] Перед проверкой if
- [ ] Один раз для всей коллекции
> В коллекцию попадают результаты только прошедших проверку элементов.
```

```compare python
result = [x for x in items if x > 0]
=== javascript typescript
const result = items.filter(x => x > 0);
> В Python условие if идёт после for.
=== java
var result = items.stream().filter(x -> x > 0).toList();
> В Python условие if входит в выражение списка.
=== csharp
var result = items.Where(x => x > 0).ToList();
> Python даёт список без вызова ToList.
=== c cpp
int size = 0;
for (int i = 0; i < n; i++)
    if (items[i] > 0) result[size++] = items[i];
> В Python фильтр и запись в список выражаются вместе.
=== php
$result = array_values(array_filter($items, fn($x) => $x > 0));
> В Python итоговые индексы сразу идут подряд.
=== go
result := []int{}
for _, x := range items {
    if x > 0 { result = append(result, x) }
}
> В Python фильтр и сбор результата объединены.
=== kotlin
val result = items.filter { it > 0 }
> В Python условие записано после for.
=== swift
let result = items.filter { $0 > 0 }
> В Python имя элемента объявляется в for.
=== rust
let result: Vec<_> = items.iter().copied().filter(|&x| x > 0).collect();
> В Python результат сразу является списком.
```

```fill py-q-130
Выбери пропущенную часть.
---
print([x for x in [-1, 2] if x [[>|<]] 0])
> В коллекцию попадают результаты только прошедших проверку элементов.
```

## Найди ошибку

```python run
print([x for x in [-1, 2] if x < 0])
```

```text output
[-1]
```

Нужны положительные числа. Исправь сравнение.

## Что запомнить

- В коллекцию попадают результаты только прошедших проверку элементов.
