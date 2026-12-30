# Ввод и строки

Программа, которая только говорит, быстро надоедает. Пора её научить слушать. За это отвечает **`std::cin`**: он тянет данные в обратную сторону, стрелками `>>`.

## Архив Горизонта

Робот спросил у Кая имя. Кай ответил: «Кай, но можно Капитан Кай Молния». Робот записал «Кай,». С запятой. Теперь на бейдже запятая.

## Читаем слова

```cpp run
#include <iostream>
#include <sstream>
#include <string>

int main() {
    std::istringstream in("Кай 25 слонов");

    std::string name;
    int count{};
    std::string what;
    in >> name >> count >> what;

    std::cout << name << " привёл " << what << ": " << count << '\n';
}
```

```text output
Кай привёл слонов: 25
```

В уроке вместо клавиатуры стоит `std::istringstream`: поток из готового текста. Настоящий `std::cin >> name` работает точно так же. Попробуй его в песочнице, там есть поле ввода.

- **`>>`** пропускает пробелы и берёт одно слово.
- Тип переменной решает, что искать: для `int` это число.

```predict cpp-q-031
В потоке `"15 чашек"`. Что получится?
---
#include <iostream>
#include <sstream>

int main() {
    std::istringstream in("15 чашек");
    int a{};
    int b{7};
    in >> a >> b;
    std::cout << a << ' ' << b << '\n';
}
= 15 0
> Второго числа нет: чтение сломалось, и `b` стало нулём. Поток запомнил беду и дальше читать откажется.
```

## Целая строка

Имя из двух слов через `>>` не прочитать. Нужен **`std::getline`**: он берёт всё до конца строки.

```cpp run
#include <iostream>
#include <sstream>
#include <string>

int main() {
    std::istringstream in("Капитан Молния\n7");

    std::string name;
    std::getline(in, name);
    int level{};
    in >> level;

    std::cout << '[' << name << "] " << level << '\n';
}
```

```text output
[Капитан Молния] 7
```

## Проверка ввода

Поток можно спросить, всё ли хорошо. Он сам превращается в `bool`.

```cpp run
#include <iostream>
#include <sstream>

int main() {
    std::istringstream in("много");
    int cups{};

    if (in >> cups) {
        std::cout << "чашек: " << cups << '\n';
    } else {
        std::cout << "это не число\n";
    }
}
```

```text output
это не число
```

```quiz cpp-q-032
Человек ввёл `пять` вместо `5`, а проверки нет. Что будет дальше?
- [ ] Программа упадёт
- [ ] `cin` спросит ещё раз
- [x] В переменной `0`, и все следующие `>>` тоже не сработают
> Поток сломан, пока его не починят через `in.clear()`. Поэтому чтение проверяют сразу.
```

## Что умеет строка

```cpp run
#include <iostream>
#include <string>

int main() {
    std::string ship = "horizon";
    ship += "-7";

    std::cout << ship << ", знаков " << ship.size() << '\n';
    std::cout << ship[0] << ' ' << ship.back() << '\n';
    std::cout << ship.substr(0, 3) << '\n';
    std::cout << (ship.find('z') != std::string::npos) << '\n';
    std::cout << std::stoi("40") + 2 << ' ' << std::to_string(7) + "!" << '\n';
}
```

```text output
horizon-7, знаков 9
h 7
hor
1
42 7!
```

- `size()` считает **байты**. Латинская буква занимает один, русская два.
- `find` возвращает место или `npos`, если ничего нет.
- `std::stoi` делает число из текста, `std::to_string` наоборот.

```fill cpp-q-033
Нужно взять строку целиком, вместе с пробелами
---
std::string title;
[[std::getline(in, title);|in >> title;]]
> `>>` остановился бы на первом пробеле.
```

```compare cpp
std::string name;
std::getline(std::cin, name);
=== c
char name[64];
fgets(name, sizeof name, stdin);
> Размер задаёшь сам. Длиннее 63 байт не влезет.
=== csharp
string? name = Console.ReadLine();
> В конце ввода вернётся `null`.
=== java
String name = scanner.nextLine();
> `Scanner` похож на поток C++: есть `nextInt()`.
=== python
name = input()
> Всегда строка, число делают через `int(...)`.
=== javascript typescript
const name = await rl.question('Имя: ');
> В Node.js, через `node:readline/promises`.
=== kotlin
val name = readln()
> Для числа добавляют `.toInt()`.
=== swift
let name = readLine() ?? ""
> Возвращает необязательное значение.
=== rust
io::stdin().read_line(&mut name)?;
> Конец строки остаётся внутри, его убирает `trim()`.
=== go
name, _ := reader.ReadString('\n')
> Конец строки остаётся внутри.
=== php
$name = trim(fgets(STDIN));
> На сайтах данные приходят иначе, из запроса.
```

```work
Чужой ввод
Пользователь введёт пустую строку, эмодзи и роман «Война и мир». Поэтому данные проверяют на входе: прочиталось ли, в нужных ли пределах. Дальше в программе им уже можно верить.
```

## Что запомнить

- `>>` берёт слово, `std::getline` целую строку.
- Чтение проверяют сразу: `if (in >> value)`.
- `size()` у строки это байты, а не буквы.
