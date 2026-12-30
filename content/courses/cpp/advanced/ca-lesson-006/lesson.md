# Ошибка: бросить или вернуть

Про исключения и `optional` ты уже знаешь. Остались два взрослых вопроса: как вернуть ошибку **с причиной** и что будет с объектом, если всё упало **посередине**.

## Архив Горизонта

Дельта переводила деньги за торт. Списала с нас, а пекарне не дошло: лифт перезагрузился. Тортом это не назвать. Деньгами тоже. Лифт говорит, что он ни при чём, и пахнет ванилью.

## expected: ответ или причина

```cpp run
#include <charconv>
#include <expected>
#include <iostream>
#include <string>
#include <string_view>

std::expected<int, std::string> readFloor(std::string_view text) {
    int floor = 0;
    auto [end, error] = std::from_chars(text.data(), text.data() + text.size(), floor);
    if (error != std::errc{} || end != text.data() + text.size()) return std::unexpected("не число");
    if (floor < 1 || floor > 9) return std::unexpected("нет такого этажа");
    return floor;
}

int main() {
    for (auto text : {"7", "семь", "40"}) {
        auto floor = readFloor(text);
        if (floor) std::cout << "еду на " << *floor << '\n';
        else std::cout << text << ": " << floor.error() << '\n';
    }
}
```

```text output
еду на 7
семь: не число
40: нет такого этажа
```

**`std::expected<T, E>`** хранит либо ответ, либо причину. Причина видна прямо в типе функции, и забыть про неё трудно.

## Цепочка без лесенки

```cpp run
#include <expected>
#include <iostream>
#include <string>

using Money = std::expected<int, std::string>;

Money check(int coins) {
    if (coins < 0) return std::unexpected("долг");
    return coins;
}

int main() {
    auto left = check(50).and_then([](int coins) { return check(coins - 80); }).transform([](int coins) { return coins * 2; });
    std::cout << left.value_or(0) << ' ' << left.error() << '\n';
}
```

```text output
0 долг
```

- **`and_then`** зовёт следующий шаг, только если прошлый удался.
- **`transform`** меняет ответ, а ошибку проносит мимо.

```quiz ca-q-061
Настройки не прочитались при запуске, без них программа не работает. Читали через пять функций. Что удобнее?
- [x] Исключение: пролетит все пять и поймается наверху
- [ ] `expected` во всех пяти функциях
- [ ] Вернуть пустые настройки и надеяться
> Редкая беда, которую чинят далеко, это исключение. Частый отказ, который решают прямо на месте, это `expected`.
```

## Что осталось после падения

```bug ca-q-062
`log.push_back` может бросить: память кончилась. Какая строка тогда оставит счёт испорченным?
---
void pay(int price) {
    coins_ -= price; <-
    log_.push_back(price);
}
> Монеты уже списаны, а записи нет. Сначала делают то, что может упасть, и только потом меняют то, что упасть не может.
```

Обещания функции на случай исключения называют **гарантиями**:

- **базовая**: ничего не утекло, объект рабочий, но мог измениться;
- **строгая**: либо всё получилось, либо всё как было;
- **`noexcept`**: не бросит никогда.

Строгую делают через копию: сделать новое рядом, потом поменять местами. Обмен не бросает.

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

class Crew {
public:
    void add(const std::vector<std::string>& names) {
        auto next = names_;
        for (const auto& name : names) {
            if (name.empty()) throw std::invalid_argument("пустое имя");
            next.push_back(name);
        }
        names_.swap(next);
    }
    std::size_t size() const { return names_.size(); }

private:
    std::vector<std::string> names_{"Рен"};
};

int main() {
    Crew crew;
    try {
        crew.add({"Кай", "", "Мира"});
    } catch (const std::invalid_argument& error) {
        std::cout << error.what() << ", в команде " << crew.size() << '\n';
    }
}
```

```text output
пустое имя, в команде 1
```

```pairs ca-q-063
Соедини функцию и её обещание
деструктор = никогда не бросает
`swap` = `noexcept`, поэтому им завершают
добавление через копию = строгая гарантия
`vector` при переезде = переносит элементы, только если перенос `noexcept`
> Последнее важно для скорости: без `noexcept` у перемещения вектор будет копировать.
```

```compare cpp
std::expected<int, Error> read();
if (auto floor = read()) use(*floor);
=== c
int read(int *out);
> Код ошибки в ответе, а сам ответ через указатель.
=== csharp
bool TryRead(string text, out int floor)
> Для ожидаемого `Try…`, для остального исключения.
=== java
int read() throws IOException { }
> Проверяемые исключения видны в объявлении.
=== kotlin
val floor = runCatching { read() }.getOrElse { 1 }
> `Result` с цепочкой, как `expected`.
=== swift
func read() throws(FloorError) -> Int { }
> Тип ошибки пишут в скобках.
=== rust
fn read() -> Result<i32, Error> { let n = parse()?; Ok(n) }
> Знак `?` выходит с ошибкой сам.
=== go
floor, err := read()
if err != nil { return err }
> Ошибка это второй ответ.
=== python
try: floor = read()
except ValueError: floor = 1
> Исключения даже для обычного.
=== javascript typescript
try { floor = read(); } catch (error) { floor = 1; }
> Тип ошибки неизвестен, пока не проверишь.
=== php
try { $floor = read(); } catch (ValueError $e) { $floor = 1; }
> Ловят по классу.
```

```work
В играх часто без исключений
Unreal и многие консольные проекты собирают с выключенными исключениями. Там ошибка это `bool`, `expected` или запись в лог. В серверах и настольных программах исключения обычны. Смешивать оба способа в одном модуле хуже, чем выбрать любой.
```

## Что запомнить

- `expected` возвращает ответ или причину.
- Сначала то, что может упасть, потом изменения.
- `swap` и деструктор не бросают.
