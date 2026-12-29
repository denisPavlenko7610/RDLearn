# Специальные методы

Цель — задать представление, равенство и согласованный хеш.

## Архив Горизонта

Координаты одной точки пришли из двух журналов. Мира хочет видеть её один раз в списке.

## Пример

```python run
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __repr__(self):
        return f"Point({self.x}, {self.y})"

print(repr(Point(2, 3)))
```

```text output
Point(2, 3)
```

Специальные методы используются встроенными операциями. repr вызывает __repr__, равенство использует __eq__, множества и словари используют __hash__. Хеш — целое число для поиска значения по ключу. Равные объекты обязаны иметь одинаковый хеш; совпадение хеша не доказывает равенство. Поля ключа, от которых зависит хеш, должны оставаться неизменными. Для чужого типа __eq__ может вернуть NotImplemented, чтобы Python попробовал другое сравнение. Для замороженного dataclass параметр eq=False отключает создание сравнения, когда ты пишешь его самостоятельно. Вычислить хеш пары координат можно через hash((x, y)).

```quiz py-q-209
Что обязано быть верно для равных ключей?
- [x] Их хеши совпадают
- [ ] Их адреса совпадают
- [ ] Их текст всегда одинаков
> Иначе словарь не сможет согласовать поиск и равенство.
```

```compare python
class Point:
    def __repr__(self):
        return "Point()"
=== javascript typescript
class Point { toString() { return "Point()"; } }
> toString задаёт текстовое представление.
=== java
class Point { public String toString() { return "Point()"; } }
> toString переопределяется методом класса.
=== csharp
class Point { public override string ToString() => "Point()"; }
> ToString переопределяется методом класса.
=== c cpp
void print_point(void) { puts("Point()"); }
> Представление задаёт отдельная функция.
=== php
class Point { public function __toString(): string { return "Point()"; } }
> Магический метод __toString задаёт преобразование к строке.
=== go
type Point struct{}
func (Point) String() string { return "Point()" }
> String реализует форматирование типа.
=== kotlin
class Point { override fun toString() = "Point()" }
> toString возвращает представление экземпляра.
=== swift
struct Point: CustomStringConvertible { var description: String { "Point()" } }
> description используется протоколом CustomStringConvertible.
=== rust
impl std::fmt::Debug for Point {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result { f.write_str("Point()") }
}
> Debug управляет форматированием через {:?}.
```

```fill py-q-210
Задай представление для repr.
---
def [[__repr__|__hash__]](self):
    return "Point()"
> __repr__ возвращает строку.
```

## Найди ошибку

```python run
class Point:
    def __init__(self, x):
        self.x = x

print(Point(2) == Point(2))
```

```text output
False
```

Задай сравнение полей через __eq__ или воспользуйся замороженным классом данных.

## Что запомнить

- Иначе словарь не сможет согласовать поиск и равенство.
