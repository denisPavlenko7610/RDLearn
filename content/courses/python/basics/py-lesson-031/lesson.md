# Итераторы

Цель — выдавать элементы по одному и обнаруживать исчерпание.

## Архив Горизонта

Табло выводит номера волн по одному. После последнего номера оно ждёт новый запуск.

## Пример

```python run
values = iter([4, 9])
print(next(values), next(values), next(values, "конец"))
```

```text output
4 9 конец
```

Итерируемый объект умеет предоставить итератор. Итератор хранит позицию и возвращает следующий элемент через next. Методы __iter__ и __next__ задают этот протокол. Когда значений больше нет, __next__ поднимает StopIteration. Цикл for сам обрабатывает завершение. next с запасным значением возвращает его при исчерпании.

```quiz py-q-201
Что вернёт next(values, "конец") после последнего значения?
- [x] Строку «конец»
- [ ] Первый элемент
- [ ] Последний элемент ещё раз
> Запасное значение используется только при исчерпании.
```

```compare python
it = iter([1, 2])
print(next(it))
=== javascript typescript
const it = [1, 2][Symbol.iterator]();
console.log(it.next().value);
> next возвращает объект со значением и признаком завершения.
=== java
var it = java.util.List.of(1, 2).iterator();
System.out.println(it.next());
> hasNext позволяет узнать, осталось ли значение.
=== csharp
var it = new[] { 1, 2 }.AsEnumerable().GetEnumerator();
if (it.MoveNext()) Console.WriteLine(it.Current);
> MoveNext сдвигает позицию, Current читает элемент.
=== c cpp
int items[] = {1, 2};
size_t cursor = 0;
printf("%d", items[cursor++]);
> Здесь позиция хранится вручную.
=== php
$it = new ArrayIterator([1, 2]);
echo $it->current();
> current читает значение, next сдвигает позицию.
=== go
items := []int{1, 2}
for _, v := range items { fmt.Println(v); break }
> range вызывает тело для каждого значения среза.
=== kotlin
val it = listOf(1, 2).iterator()
println(it.next())
> next возвращает следующий элемент.
=== swift
var it = [1, 2].makeIterator()
print(it.next() as Any)
> next возвращает Optional, nil означает конец.
=== rust
let mut it = [1, 2].into_iter();
println!("{:?}", it.next());
> next возвращает Option, None означает конец.
```

```fill py-q-202
Получи очередное значение.
---
value = [[next|iter]](source)
> next читает следующий элемент.
```

## Найди ошибку

```python run
values = iter([1, 2])
print(next(values), next(iter([1, 2])))
```

```text output
1 1
```

Переиспользуй тот же итератор, чтобы продолжить обход.

## Что запомнить

- Запасное значение используется только при исчерпании.
