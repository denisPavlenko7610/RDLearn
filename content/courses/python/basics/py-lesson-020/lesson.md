# Функции высшего порядка

Цель — передавать функции для сортировки и фильтрации.

## Архив Горизонта

Иона смотрит на одну полку двумя способами: по времени возврата и по номеру карточки.

## Полка в двух порядках

```python run
def length(text):
    return len(text)

print(sorted(["bbb", "a", "cc"], key=length))
```

```text output
['a', 'cc', 'bbb']
```

Функция высшего порядка принимает другую функцию или возвращает её. key у sorted получает функцию, которая вычисляет ключ сортировки для каждого элемента. Передавай length без скобок: length(...) вызвала бы её сразу. Предикат — функция, возвращающая True или False; им удобно передать правило отбора, чтобы переиспользовать обход данных.

```quiz py-q-149
Что передаётся в key=length?
- [x] Сама функция
- [ ] Число после вызова
- [ ] Отсортированный список
> Имя без круглых скобок ссылается на функцию.
```

```compare python
result = sorted(items, key=len)
=== javascript typescript
const result = [...items].sort((a, b) => a.length - b.length);
> Компаратор получает пару строк, а key в Python получает одну.
=== java
var result = items.stream().sorted(java.util.Comparator.comparingInt(String::length)).toList();
> comparingInt строит компаратор по ключу, как key.
=== csharp
var result = items.OrderBy(s => s.Length).ToList();
> OrderBy принимает функцию ключа.
=== c cpp
// C: стандартный qsort вызывает функцию сравнения
qsort(items, count, sizeof(items[0]), compare);
> qsort сортирует массив на месте и ожидает функцию сравнения.
=== php
$result = $items;
usort($result, fn($a, $b) => strlen($a) <=> strlen($b));
> usort меняет массив и принимает функцию сравнения.
=== go
result := append([]string{}, items...)
sort.SliceStable(result, func(i, j int) bool { return len(result[i]) < len(result[j]) })
> Функция сравнивает элементы по индексам.
=== kotlin
val result = items.sortedBy { it.length }
> sortedBy принимает функцию ключа.
=== swift
let result = items.sorted { $0.count < $1.count }
> sorted принимает функцию сравнения пары, а не ключ.
=== rust
let mut result = items.clone();
result.sort_by_key(|item| item.chars().count());
> sort_by_key сортирует копию на месте по переданному ключу.
```

```fill py-q-150
Выбери пропущенную часть.
---
print(sorted(["aa", "b"], key=[[len|str]]))
> Имя без круглых скобок ссылается на функцию.
```

## Найди ошибку

```python run
items = ["aa", "b"]
print(sorted(items))
```

```text output
['aa', 'b']
```

Передай len как ключ, чтобы сравнивать длину, а не сами строки.

```work
key встретишь каждый день
`max(orders, key=lambda o: o.total)`, `sorted(users, key=...)`: так пишут постоянно. А вот `map` и `filter` в современном коде уступили включениям. Для «сортировать по полю» есть готовое: `operator.attrgetter("total")`.
```

## Что запомнить

- Имя без круглых скобок ссылается на функцию.
