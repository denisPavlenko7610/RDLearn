# Цели CMake

Один `add_executable` на весь проект это как один шкаф на всю станцию. **Цель** (target) это коробка с именем: библиотека, программа или тесты. Каждая знает свои файлы и своих соседей.

## Архив Горизонта

Даша нарисовала схему станции: коробки и стрелки. Рен добавил стрелку от кухни к себе. Теперь по плану кухня зависит от Рена. Кухня закрыта на учёт.

## Из чего проект

```diagram
robot_core <class> | библиотека | вся логика
robot <step> | программа | только main.cpp
robot_tests <step> | тесты | GoogleTest

json <data> | чужая библиотека | нужна только внутри
---
robot -> robot_core: PRIVATE
robot_tests -> robot_core: PRIVATE
robot_core ..> json: PRIVATE
---
1. robot_core > json: Библиотека сама читает настройки, наружу json не показывает
2. robot > robot_core: Программе хватает логики, про json она не знает
3. robot_tests > robot_core: Тесты берут ту же логику, без main
> Логику кладут в библиотеку именно поэтому: программу из тестов не подключить, у неё есть свой `main`.
```

```walk
add_library(robot_core src/arm.cpp src/settings.cpp)
target_include_directories(robot_core PUBLIC include)
target_compile_features(robot_core PUBLIC cxx_std_23)
target_link_libraries(robot_core PRIVATE json)

add_executable(robot src/main.cpp)
target_link_libraries(robot PRIVATE robot_core)
---
Библиотека и её файлы.
> 1
Заголовки нужны и ей, и тем, кто её возьмёт: `PUBLIC`.
> 2
Язык тоже передаётся дальше: заголовки написаны на C++23.
> 3
`json` нужен только в `settings.cpp`. Соседям его не показываем.
> 4
Программа берёт библиотеку и вместе с ней всё, что было `PUBLIC`.
> 6-7
```

## Кому видно

```pairs ca-q-161
Соедини слово и смысл
`PRIVATE` = нужно только мне для сборки
`PUBLIC` = нужно и мне, и тем, кто меня берёт
`INTERFACE` = мне не нужно, нужно только соседям
> `INTERFACE` бывает у библиотек из одних заголовков: собирать у них нечего.
```

```quiz ca-q-162
В `robot.h` написано `#include <json.h>`. Чем должна быть связь с `json`?
- [ ] `PRIVATE`, библиотека чужая
- [x] `PUBLIC`: заголовок увидят все, кто подключит `robot.h`
- [ ] `INTERFACE`, ведь это заголовок
> Правило простое: видно в твоём `.h`, значит, `PUBLIC`. Только в `.cpp`, значит, `PRIVATE`.
```

```bug ca-q-163
Какая строка заразит своим флагом весь проект, даже чужие библиотеки?
---
add_library(robot_core src/arm.cpp)
target_include_directories(robot_core PUBLIC include)
add_compile_options(-Werror) <-
target_link_libraries(robot PRIVATE robot_core)
> Команды без `target_` действуют на всё, что ниже. Пиши `target_compile_options(robot_core PRIVATE -Werror)`.
```

## Что пересоберётся

CMake помнит, кто кого включает. Поменял `.cpp`, пересобирается один файл. Поменял `.h`, пересобираются **все**, кто его видит, даже через третьи руки.

```cpp run
#include <algorithm>
#include <iostream>
#include <map>
#include <string>
#include <vector>

int main() {
    std::map<std::string, std::vector<std::string>> includes{
        {"arm.cpp", {"arm.h", "bolt.h"}},
        {"leg.cpp", {"leg.h"}},
        {"main.cpp", {"arm.h", "leg.h", "bolt.h"}},
    };
    for (std::string changed : {"bolt.h", "leg.cpp"}) {
        std::cout << changed << ": ";
        for (const auto& [file, headers] : includes)
            if (file == changed || std::ranges::contains(headers, changed)) std::cout << file << ' ';
        std::cout << '\n';
    }
}
```

```text output
bolt.h: arm.cpp main.cpp 
leg.cpp: leg.cpp 
```

Поэтому в заголовках держат мало: лишний `#include` это минуты каждый день. Вместо него часто хватает **предварительного объявления**: `class Robot;`.

```compare cpp
add_library(robot_core src/arm.cpp)
target_link_libraries(robot PRIVATE robot_core)
=== c
add_library(robot_core src/arm.c)
> Тот же CMake, ещё любят Meson и Make.
=== csharp
<ProjectReference Include="../Robot.Core/Robot.Core.csproj" />
> Зависимости всегда видны дальше, если не поставить `PrivateAssets`.
=== java
dependencies { implementation project(':core') }
> `implementation` как `PRIVATE`, `api` как `PUBLIC`.
=== kotlin
dependencies { implementation(projects.core) }
> Тот же Gradle.
=== swift
.target(name: "Robot", dependencies: ["RobotCore"])
> `Package.swift`.
=== rust
[dependencies]
robot-core = { path = "../core" }
> Собирает и качает одна программа, Cargo.
=== go
import "robot/core"
> Пакет это папка, описывать нечего.
=== python
dependencies = ["robot-core"]
> `pyproject.toml`.
=== javascript typescript
{"dependencies": {"robot-core": "workspace:*"}}
> Рабочие области npm и pnpm.
=== php
{"require": {"station/robot-core": "*"}}
> Composer.
```

```work
Библиотека, программа, тесты
Почти любой проект на C++ начинают с этой тройки. Сборку ускоряют **Ninja** (`-G Ninja`) и кэш **ccache**: он узнаёт файл, который уже собирал. В больших проектах ещё следят, чтобы стрелки между целями не замыкались в кольцо.
```

## Что запомнить

- Логика в библиотеке, `main.cpp` отдельно.
- Видно в заголовке, значит, `PUBLIC`.
- Команды с `target_`, а не на весь проект.
