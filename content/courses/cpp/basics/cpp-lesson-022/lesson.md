# Ошибки: исключения и optional

Файл не открылся, число не разобралось, гость не нашёлся. Одно из этого беда, другое обычное дело. И сообщать о них надо по-разному.

## Архив Горизонта

Робот не нашёл Рена и поднял тревогу: сирены, прожекторы, вертолёт. Рен был на кухне. Мира объяснила роботу разницу между «пропал человек» и «отошёл за бутербродом». Вертолёт остался на обед.

## Исключение

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>

int readCharge(const std::string& text) {
    int charge = std::stoi(text);
    if (charge < 0 || charge > 100) {
        throw std::out_of_range("заряд " + text + "% не бывает");
    }
    return charge;
}

int main() {
    for (const std::string text : {"80", "999", "много"}) {
        try {
            std::cout << readCharge(text) << "%\n";
        } catch (const std::out_of_range& error) {
            std::cout << "странно: " << error.what() << '\n';
        } catch (const std::exception& error) {
            std::cout << "не число: " << error.what() << '\n';
        }
    }
}
```

```text output
80%
странно: заряд 999% не бывает
не число: stoi: no conversion
```

- **`throw`** бросает ошибку и прерывает всё, пока её не поймают.
- **`catch`** ловит по типу, сверху вниз: частные типы раньше общих.
- Ловят по `const&`: копия срезала бы лишнее.

Свой класс ошибки обычно наследуют от `std::runtime_error`: сообщение и `what()` уже готовы.

```order cpp-q-221
В каком порядке ставить catch
1. catch (const NoSuchRoom& error)
2. catch (const std::runtime_error& error)
3. catch (const std::exception& error)
4. catch (...)
> От частного к общему. `std::exception` первым забрал бы всё себе. Три точки ловят вообще что угодно.
```

## Не поймали

```cpp run crash
#include <iostream>
#include <stdexcept>

int main() {
    std::cout << "ищу Рена\n";
    throw std::runtime_error("не нашёл");
}
```

Никто не поймал, и программа закончилась аварийно. Так она хотя бы не продолжит работать с испорченными данными.

## Пустой ответ

«Не нашёл» это часто не беда, а один из ответов. Для него есть **`std::optional`**: либо значение, либо пусто.

```cpp run
#include <iostream>
#include <map>
#include <optional>
#include <string>

std::optional<int> findRoom(const std::string& name) {
    static const std::map<std::string, int> rooms{{"Mira", 3}, {"Kai", 5}};
    auto it = rooms.find(name);
    if (it == rooms.end()) return std::nullopt;
    return it->second;
}

int main() {
    if (auto room = findRoom("Kai")) {
        std::cout << "Кай в комнате " << *room << '\n';
    }
    std::cout << "Рен в комнате " << findRoom("Ren").value_or(0) << '\n';
}
```

```text output
Кай в комнате 5
Рен в комнате 0
```

По типу сразу видно: ответа может не быть. Указатель `nullptr` говорит то же самое, но для вещей, которые живут где-то ещё.

```pairs cpp-q-222
Чем сообщить
комната не нашлась = std::optional
файл настроек пропал, работать нельзя = исключение
в свой код пришёл минус вместо размера = assert
важна причина отказа = std::expected
> `assert` ловит ошибки программиста, а не пользователя. В выпуске его обычно выключают.
```

## Значение или причина

**`std::expected`** хранит либо результат, либо объяснение.

```cpp run
#include <charconv>
#include <expected>
#include <iostream>
#include <string>

std::expected<int, std::string> parse(const std::string& text) {
    int value{};
    auto [end, error] = std::from_chars(text.data(), text.data() + text.size(), value);
    if (error != std::errc{}) return std::unexpected("не число");
    if (end != text.data() + text.size()) return std::unexpected("лишнее в конце");
    return value;
}

int main() {
    for (const std::string text : {"42", "7 чашек", "чай"}) {
        auto result = parse(text);
        if (result) std::cout << *result << '\n';
        else std::cout << text << ": " << result.error() << '\n';
    }
}
```

```text output
42
7 чашек: лишнее в конце
чай: не число
```

```quiz cpp-q-223
`*room` у пустого `optional`. Что будет?
- [ ] Вернётся ноль
- [ ] Вылетит исключение
- [x] UB: проверяй перед звёздочкой или бери `value()`
> `value()` у пустого бросит `std::bad_optional_access`. А `value_or(0)` спокойно вернёт запасное.
```

```compare cpp
throw std::runtime_error("нет файла");
std::optional<int> room = findRoom("Ren");
=== c
if (!file) return -1;
> Исключений нет: возвращают код, а его забывают проверить.
=== csharp
throw new FileNotFoundException();
int? room = FindRoom("Ren");
> `?` у типа играет роль `optional`.
=== java
throw new IOException("нет файла");
Optional<Integer> room = findRoom("Ren");
> Проверяемые исключения пишут в заголовке метода.
=== kotlin
throw IOException("нет файла")
val room: Int? = findRoom("Ren")
> Запасное значение: `room ?: 0`.
=== swift
throw FileError.missing
let room: Int? = findRoom("Ren")
> Вызов, который может бросить, помечают `try`.
=== rust
return Err("нет файла".into());
let room: Option<i32> = find_room("Ren");
> Исключений нет, `Result` это тот же `expected`.
=== go
return 0, errors.New("нет файла")
room, ok := rooms["Ren"]
> Ошибка это второй ответ функции.
=== python
raise FileNotFoundError("нет файла")
room = rooms.get("Ren")
> Пусто это `None`.
=== javascript typescript
throw new Error('нет файла');
const room = rooms.get('Ren') ?? 0;
> Пусто это `undefined`.
=== php
throw new RuntimeException('нет файла');
$room = $rooms['Ren'] ?? null;
> Очень похоже на C++.
```

```work
Без исключений вовсе
В Unreal Engine и во многих играх исключения выключены флагом: предсказуемость кадра важнее. Там возвращают `bool` или `TOptional`. В обычных программах исключения нормальны, но бросают их для редких бед. Бросок дорогой, а обычный путь почти бесплатный.
```

## Что запомнить

- Редкая беда это исключение, обычное «нет» это `optional`.
- Лови по `const&`, от частного к общему.
- У пустого `optional` звёздочку не ставят.
