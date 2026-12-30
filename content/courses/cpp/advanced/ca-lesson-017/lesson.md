# Чужие библиотеки и пресеты

Свой разбор JSON писать не надо, он уже написан. Вопрос только, как его взять, чтобы через год на другом компьютере собралось **то же самое**.

## Архив Горизонта

Кай заказал винт. Приехал винт, к нему гайка, к гайке ключ, к ключу ящик, к ящику грузчик. Грузчик остался на ужин. Это называется «транзитивные зависимости».

## Взять исходники

```cmake
include(FetchContent)
FetchContent_Declare(json
    URL https://github.com/nlohmann/json/releases/download/v3.12.0/json.tar.xz
    URL_HASH SHA256=…)
FetchContent_MakeAvailable(json)

target_link_libraries(robot_core PRIVATE nlohmann_json::nlohmann_json)
```

**FetchContent** качает и собирает библиотеку вместе с твоим проектом. Точная версия и хеш обязательны: ветка `main` завтра будет другой.

## Взять через менеджер

Когда библиотек много, берут менеджер пакетов: **vcpkg** или **Conan**. Список лежит в проекте:

```json
{
    "name": "robot",
    "dependencies": ["fmt", {"name": "gtest", "version>=": "1.17.0"}],
    "builtin-baseline": "…"
}
```

В CMake останется обычное `find_package(fmt CONFIG REQUIRED)`.

```pairs ca-q-171
Соедини способ и случай
`FetchContent` = одна или две небольшие библиотеки
vcpkg или Conan = десятки, некоторые собираются по полчаса
файл `.h` в папке проекта = библиотека из одного заголовка
пакет системы (`apt`) = программа только для этого Linux
> Главное не смешивать: два способа для одной библиотеки дадут две её копии.
```

## Номер версии говорит

**3.12.0**: первое число меняют, когда старый код может сломаться, второе, когда добавили новое, третье, когда только чинили.

```cpp run
#include <iostream>
#include <sstream>
#include <string>
#include <tuple>

std::tuple<int, int, int> parse(const std::string& text) {
    int major = 0, minor = 0, patch = 0;
    char dot = '.';
    std::istringstream(text) >> major >> dot >> minor >> dot >> patch;
    return {major, minor, patch};
}

int main() {
    std::cout << (std::string("3.9.0") < std::string("3.12.0")) << ' ';
    std::cout << (parse("3.9.0") < parse("3.12.0")) << '\n';
}
```

```text output
0 1
```

Как текст `3.9` больше: символ `9` идёт после `1`. Версии сравнивают числами.

```quiz ca-q-172
Обновляешься с 2.4.1 на 3.0.0. Чего ждать?
- [ ] Ничего, номер это украшение
- [x] Старый код может не собраться: читай список изменений
- [ ] Только исправлений ошибок
> Поменялось первое число. Для 2.4.2 было бы достаточно запустить тесты.
```

## Пресеты: одна команда на всех

Флаги, генератор, папка, путь к vcpkg. Чтобы не диктовать их каждому, пишут **`CMakePresets.json`**:

```json
{
    "version": 8,
    "configurePresets": [
        {
            "name": "debug",
            "generator": "Ninja",
            "binaryDir": "build/debug",
            "cacheVariables": {
                "CMAKE_BUILD_TYPE": "Debug",
                "CMAKE_CXX_FLAGS": "-fsanitize=address,undefined"
            }
        }
    ],
    "buildPresets": [{"name": "debug", "configurePreset": "debug"}]
}
```

```text
cmake --preset debug
cmake --build --preset debug
```

Те же слова работают у тебя, у соседа, в CLion, Visual Studio и на сервере сборки.

```order ca-q-173
Новый человек собирает проект
1. git clone
2. cmake --preset debug
3. cmake --build --preset debug
4. ctest --test-dir build/debug
> Если нужен пятый шаг «спроси Кая», проект описан не до конца.
```

```bug ca-q-174
Вчера проект собирался, сегодня нет, а код никто не трогал. Где причина?
---
FetchContent_Declare(json
    GIT_REPOSITORY https://github.com/nlohmann/json.git
    GIT_TAG develop) <-
> Ветка живая: вчера в ней был один код, сегодня другой. Укажи номер выпуска или хеш коммита.
```

```compare cpp
find_package(fmt CONFIG REQUIRED)
=== c
pkg-config --libs libpng
> Тот же vcpkg и Conan, или пакеты системы.
=== csharp
<PackageReference Include="Serilog" Version="4.3.0" />
> NuGet.
=== java kotlin
implementation("com.google.code.gson:gson:2.13.1")
> Maven Central.
=== swift
.package(url: "https://github.com/apple/swift-log", from: "1.6.0")
> Точные версии хранит `Package.resolved`.
=== rust
serde = "1.0"
> Точные версии в `Cargo.lock`.
=== go
require github.com/google/uuid v1.6.0
> Хеши лежат в `go.sum`.
=== python
dependencies = ["httpx>=0.28"]
> Точные версии в `uv.lock`.
=== javascript typescript
{"dependencies": {"zod": "^4.1.0"}}
> Точные версии в `package-lock.json`.
=== php
{"require": {"monolog/monolog": "^3.9"}}
> Точные версии в `composer.lock`.
```

```work
Каждая библиотека это обязательство
Её придётся обновлять, проверять лицензию и чинить, когда автор бросит проект. Поэтому перед `find_package` спрашивают: сколько людей её поддерживает, когда был последний выпуск, хватит ли пятидесяти своих строк. Лицензию GPL в закрытую программу не берут.
```

## Что запомнить

- Версия точная: номер выпуска или хеш.
- Первое число выросло, жди поломок.
- Пресет хранит флаги за всех.
