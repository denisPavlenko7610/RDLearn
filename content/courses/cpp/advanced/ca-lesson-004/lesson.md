# Концепты

Шаблон пускает всех, а ломается внутри, в чужом коде. **Концепт** ставит проверку на вход: тип подходит или нет, и сразу ясно почему.

## Архив Горизонта

На двери склада написали «только круглое». До этого Кай занёс диван. Диван вошёл. Наполовину. Уже год это «диван у входа», и он на плане здания.

## Требование на входе

```cpp run
#include <concepts>
#include <iostream>

template <std::integral T>
bool isEven(T value) {
    return value % 2 == 0;
}

int main() {
    std::cout << isEven(10) << isEven(7L) << '\n';
}
```

```text output
10
```

Вместо `typename` стоит **концепт** `std::integral`: только целые типы. Дробь теперь остановят у двери.

```cpp run broken
#include <concepts>
#include <iostream>

template <std::integral T>
bool isEven(T value) {
    return value % 2 == 0;
}

int main() {
    std::cout << isEven(2.5) << '\n';
}
```

Сообщение говорит прямо: `double` не выполняет `integral`. Без концепта ругались бы на `%` где-то внутри.

```quiz ca-q-041
Чем концепт лучше обычного шаблона?
- [ ] Программа работает быстрее
- [x] Ошибка появляется у вызова и называет, чего не хватает
- [ ] Тип можно выбрать во время работы
> На скорость концепты не влияют. Всё проверяется при сборке и исчезает.
```

## Свой концепт

```cpp run
#include <concepts>
#include <iostream>
#include <string>

template <typename T>
concept Speaker = requires(T who) {
    { who.name() } -> std::convertible_to<std::string>;
    who.speak();
};

struct Robot {
    std::string name() const { return "Байт"; }
    void speak() const { std::cout << "бип\n"; }
};

void introduce(const Speaker auto& who) {
    std::cout << who.name() << ": ";
    who.speak();
}

int main() {
    introduce(Robot{});
    std::cout << Speaker<Robot> << Speaker<int> << '\n';
}
```

```text output
Байт: бип
10
```

- **`requires`** перечисляет выражения, которые должны собираться. Они не выполняются.
- `{ … } -> концепт` проверяет ещё и тип ответа.
- `Speaker<int>` это обычное значение `true` или `false`, известное при сборке.

Наследовать `Robot` ни от чего не пришлось. Подходит любой тип, у которого есть нужное.

```fill ca-q-042
Разреши только типы, которые можно сравнивать знаком `<` и `==`
---
template <[[std::totally_ordered|std::integral]] T>
T larger(T a, T b);
> `std::totally_ordered` подходит и строкам, и числам. `std::integral` пустил бы только целые.
```

## Выбор версии по концепту

Две функции с одним именем, а компилятор берёт ту, чьи требования строже.

```predict ca-q-043
Обе версии подходят целому числу, но вторая требует больше
---
#include <concepts>
#include <iostream>

template <typename T>
void show(T) { std::cout << "что-то\n"; }

template <std::integral T>
void show(T) { std::cout << "целое\n"; }

int main() {
    show(2.5);
    show(7);
}
= что-то
= целое
> Для `2.5` вторая версия закрыта. Для `7` открыты обе, и побеждает та, что с требованием.
```

```compare cpp
template <typename T>
concept Named = requires(T t) { t.name(); };
=== c
/* Требований к типу выразить нечем */
> Остаётся договорённость в комментарии.
=== csharp
interface INamed { string Name { get; } }
void Greet<T>(T who) where T : INamed { }
> Тип обязан объявить, что он `INamed`.
=== java
<T extends Named> void greet(T who) { }
> Наследование от интерфейса обязательно.
=== kotlin
fun <T> greet(who: T) where T : Named, T : Speaker { }
> Требований может быть несколько.
=== swift
func greet(_ who: some Named) { }
> Протокол можно добавить и чужому типу.
=== rust
fn greet(who: impl Named) { }
> Трейт реализуют отдельно от типа.
=== go
type Named interface{ Name() string }
> Подходит любой тип с таким методом, как и в C++.
=== typescript
function greet<T extends {name(): string}>(who: T) { }
> Сравнивают по форме, а не по имени.
=== python
class Named(Protocol):
    def name(self) -> str: ...
> Проверяет mypy, а не сам Python.
=== javascript
if (typeof who.name === 'function') { }
> Только проверка на ходу.
=== php
function greet(Named $who): void { }
> Нужен интерфейс.
```

```work
Бери готовые
Стандартных концептов хватает почти на всё: `std::integral`, `std::invocable`, `std::ranges::range`, `std::movable`. Свой пишут для границы библиотеки, где ошибку увидит чужой человек. Во внутренней функции на один файл концепт ради концепта только шумит.
```

## Что запомнить

- Концепт проверяет тип на входе.
- `requires` перечисляет, что тип должен уметь.
- Из подходящих версий берут самую требовательную.
