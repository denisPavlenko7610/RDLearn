# Сборка и инструменты

В уроках компилятор прятался за кнопкой. Пора познакомиться с ним лично: на своём компьютере ты зовёшь его сам, а чаще просишь об этом **CMake**.

## Архив Горизонта

Рен собрал робота без инструкции. Осталось три детали. «Запасные», решил Рен. Робот пошёл налево. Всегда. Запасные детали отвечали за направо.

## Одной командой

Нужен компилятор. В Windows ставят Visual Studio с пунктом «Разработка на C++», в macOS `xcode-select --install`, в Ubuntu `sudo apt install build-essential cmake`.

```text
g++ -std=c++23 -Wall -Wextra -g main.cpp tea.cpp -o robot
./robot
```

```pairs cpp-q-241
За что отвечает флаг
-std=c++23 = версия языка
-Wall -Wextra = показать предупреждения
-g = положить данные для отладчика
-O2 = ускорить программу
> В MSVC имена другие: `/std:c++23preview`, `/W4`, `/Zi`, `/O2`. Смысл тот же.
```

Предупреждения включай всегда. Половину ошибок этого курса они называют сами.

```cpp run
#include <iostream>
#include <vector>

int main() {
    std::vector<int> parts{4, 8, 15};
    int spare = 3;
    for (int i = 0; i < parts.size(); ++i) {
        std::cout << parts[i] << ' ';
    }
    std::cout << '\n';
}
```

```text output
4 8 15 
```

Программа работает, но под ней два замечания. `spare` никому не нужна, а `i` сравнивают с числом без знака.

## CMake

Из ста файлов команду руками не наберёшь, а на трёх системах она ещё и разная. **CMake** читает описание проекта и сам готовит сборку.

```walk
cmake_minimum_required(VERSION 3.25)
project(robot LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(tea src/tea.cpp)
target_include_directories(tea PUBLIC include)

add_executable(robot src/main.cpp)
target_link_libraries(robot PRIVATE tea)
---
Имя проекта и язык. Версия CMake стоит первой.
> 1-2
Просим C++23 и запрещаем молча взять старый.
> 4-5
Библиотека из одного файла: её можно взять и в программу, и в тесты.
> 7
Где лежат заголовки. `PUBLIC`: видно и тем, кто библиотеку подключит.
> 8
Сама программа и то, с чем её связать.
> 10-11
```

```text
cmake -B build
cmake --build build
```

Первая команда готовит папку `build`, вторая собирает. Папку `build` в Git не кладут.

```order cpp-q-242
Добавляем файл lamp.cpp в проект
1. Создать include/lamp.h и src/lamp.cpp
2. Дописать src/lamp.cpp в add_library
3. cmake --build build
4. Запустить программу
> Забыл второй шаг, и компоновщик скажет «undefined reference»: файл есть, а в сборке его нет.
```

## Debug и Release

В **Debug** программа медленная, зато отладчик видит каждую строку. В **Release** компилятор переставляет и выбрасывает код, и всё летает. Работают в Debug, скорость меряют только в Release.

```quiz cpp-q-243
В Debug всё хорошо, а в Release игра падает. Что подозревать первым?
- [ ] Компилятор сломан
- [x] Неопределённое поведение в своём коде
- [ ] Мало памяти
> Переменная без значения, выход за край, висячая ссылка: в Debug им часто везёт. Ищут их санитайзером.
```

## Кто ищет ошибки

```cpp run crash
#include <iostream>
#include <vector>

int broken(const std::vector<int>& parts, int from) {
    int total = 0;
    for (int i = from; i <= std::ssize(parts); ++i) total += parts[i];
    return total;
}

int main() {
    std::cout << broken({4, 8, 15}, 1) << '\n';
}
```

- **Санитайзеры**: `-fsanitize=address,undefined`. Программа сама скажет строку и причину. Уроки собраны с похожей проверкой.
- **Отладчик**: `gdb`, `lldb` или кнопка в редакторе. Останавливает на строке и показывает переменные.
- **clang-tidy** читает код и советует, **clang-format** ставит пробелы за тебя.

```compare cpp
cmake -B build
cmake --build build
=== c
cmake -B build && cmake --build build
> Тот же CMake, а в старых проектах `make`.
=== csharp
dotnet run
> Файл проекта `.csproj`.
=== java kotlin
./gradlew run
> Или Maven. Gradle скачивает и библиотеки.
=== rust
cargo run
> Сборка, библиотеки и тесты в одной программе.
=== go
go run .
> Описывать сборку не надо.
=== swift
swift run
> Описание в `Package.swift`.
=== python
python main.py
> Собирать нечего.
=== javascript typescript
npm start
> Команду пишут в `package.json`.
=== php
composer install
> Качает библиотеки. Сборки нет.
```

```work
Откуда берут библиотеки
Одного магазина, как npm, у C++ нет. Берут **vcpkg** или **Conan**: перечисляешь библиотеки в файле, и CMake их находит. На сборочном сервере проект собирают тремя компиляторами, гоняют тесты с санитайзерами и только потом разрешают слить код.
```

## Что запомнить

- `-Wall -Wextra` включены всегда.
- `cmake -B build`, потом `cmake --build build`.
- Упало странно, собери с `-fsanitize=address,undefined`.
