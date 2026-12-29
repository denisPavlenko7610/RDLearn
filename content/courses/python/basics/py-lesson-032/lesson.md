# Генераторы

Напишем итератор обычной функцией и будем получать значения только тогда, когда они нужны.

## Архив Горизонта

Журнал тепловых датчиков растёт всю ночь. Вера пробовала загрузить его в список целиком, и старый компьютер задумался надолго.

## yield отдаёт и ждёт

```python run
def bays(count):
    for number in range(1, count + 1):
        print("готовлю", number)
        yield number

reader = bays(2)
print("создан")
print(next(reader))
print(next(reader))
```

```text output
создан
готовлю 1
1
готовлю 2
2
```

Функция с `yield` называется **генератором**. Вызов `bays(2)` не выполняет тело, а создаёт итератор. Каждый `next` выполняет код до следующего `yield`, отдаёт значение и замирает на этом месте вместе со всеми переменными.

`return` завершает функцию насовсем, `yield` только приостанавливает.

```quiz py-q-184
Что происходит при вызове функции-генератора?
- [x] Создаётся генератор, тело пока не выполняется
- [ ] Функция сразу выполняется до конца
- [ ] Возвращается готовый список всех значений
> Код идёт только по запросу следующего значения.
```

```compare python
def numbers():
    yield 1
    yield 2
=== javascript typescript
function* numbers() {
  yield 1;
  yield 2;
}
> Генератор помечают звёздочкой после function.
=== java
var numbers = java.util.stream.IntStream.rangeClosed(1, 2);
> Слова yield для генераторов нет, ленивую обработку дают Stream.
=== csharp
IEnumerable<int> Numbers() {
    yield return 1;
    yield return 2;
}
> Пишут yield return, выполнение тоже ленивое.
=== c cpp
auto numbers = std::views::iota(1, 3);
> В C++20 есть ленивые диапазоны и корутины с co_yield; в C это пишут структурой с состоянием.
=== php
function numbers() {
    yield 1;
    yield 2;
}
> yield работает почти как в Python.
=== go
func numbers(yield func(int) bool) {
    _ = yield(1) && yield(2)
}
> Вместо yield как слова передают функцию; такие итераторы есть с Go 1.23.
=== kotlin
val numbers = sequence {
    yield(1)
    yield(2)
}
> sequence строит ленивую последовательность.
=== swift
let numbers = AnySequence([1, 2].lazy)
> Ключевого слова для генераторов нет: используют lazy и свои итераторы.
=== rust
let numbers = (1..=2).into_iter();
> Ленивость дают итераторы, отдельного yield в стабильном Rust нет.
```

## Поток без списка

```python run
def parse(lines):
    for line in lines:
        yield int(line)

def only_hot(values):
    for value in values:
        if value > 30:
            yield value

readings = ["21", "35", "29", "41"]
print(sum(only_hot(parse(readings))))
```

```text output
76
```

Генераторы соединяют в цепочку: каждое значение проходит все шаги, и только потом берётся следующее. В памяти одновременно лежит одно значение, а не весь промежуточный список.

Короткая форма — генераторное выражение: как включение списка, но в круглых скобках.

```python run
squares = (n * n for n in range(4))
print(sum(squares))
print(sum(squares))
```

```text output
14
0
```

Второй `sum` получил ноль: генератор — итератор и проходится один раз.

```fill py-q-185
Нужна ленивая последовательность удвоенных чисел.
---
doubled = [[(n * 2 for n in values)|[n * 2 for n in values]]]
> Круглые скобки создают генератор, квадратные сразу строят список.
```

## Найди ошибку

```python run
def names():
    return "A7"
    yield "B2"

print(list(names()))
```

```text output
[]
```

`return` стоит раньше `yield`: генератор заканчивается, не отдав ничего. Замени `return` на `yield`.

## Что запомнить

- `yield` отдаёт значение и приостанавливает функцию.
- Цепочка генераторов обрабатывает поток по одному элементу.
- Генератор проходится один раз.
