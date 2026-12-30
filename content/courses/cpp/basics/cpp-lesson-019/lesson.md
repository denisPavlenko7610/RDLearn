# RAII: взял и вернул

Память это не единственное, что надо вернуть. Есть файлы, замки, соединения. В C++ для всего этого один приём с ужасным именем **RAII** и простой мыслью: занял в конструкторе, вернул в деструкторе.

## Архив Горизонта

Марк просил закрывать за собой сейф. Все обещали. Сейф стоял открытый, в нём жил кот. Марк поставил дверь, которая закрывается сама, когда выходишь. Кот теперь внутри и требует адвоката.

## Замок, который не забыть

```cpp run
#include <iostream>
#include <stdexcept>

class SafeDoor {
public:
    SafeDoor() { std::cout << "сейф открыт\n"; }
    ~SafeDoor() { std::cout << "сейф закрыт\n"; }
};

void takeMoney(int sum) {
    SafeDoor door;
    if (sum > 100) throw std::runtime_error("столько нет");
    std::cout << "взяли " << sum << '\n';
}

int main() {
    takeMoney(50);
    try {
        takeMoney(500);
    } catch (const std::exception& error) {
        std::cout << "ой: " << error.what() << '\n';
    }
}
```

```text output
сейф открыт
взяли 50
сейф закрыт
сейф открыт
сейф закрыт
ой: столько нет
```

Исключение вылетело из середины, а сейф всё равно закрыт. По дороге наверх язык зовёт деструкторы всех местных вещей. Ни одна другая уборка так не умеет.

```order cpp-q-191
Что произойдёт при исключении
1. SafeDoor door; открывает сейф
2. throw прерывает функцию
3. ~SafeDoor() закрывает сейф
4. catch печатает ошибку
> Сначала уборка, потом `catch`. К моменту разговора об ошибке сейф уже закрыт.
```

## Они уже есть

```cpp run
#include <fstream>
#include <iostream>
#include <mutex>
#include <string>

std::mutex door;

int main() {
    {
        std::ofstream log("log.txt");
        log << "Марк пришёл\n";
    }

    std::ifstream saved("log.txt");
    std::string line;
    std::getline(saved, line);
    std::cout << line << '\n';

    std::scoped_lock lock(door);
    std::cout << "дверь моя до конца main\n";
}
```

```text output
Марк пришёл
дверь моя до конца main
```

`ofstream` закрывает файл, `scoped_lock` отпускает замок, `unique_ptr` возвращает память. Все они RAII. Блок `{ }` вокруг записи тут не для красоты: без него файл не был бы дописан к моменту чтения.

```pairs cpp-q-192
Кто что вернёт сам
std::unique_ptr = память
std::ofstream = файл
std::scoped_lock = замок
std::jthread = поток: дождётся его конца
> Поэтому в хорошем коде на C++ почти нет слов «закрыть» и «освободить».
```

## Своя обёртка

Библиотеки на C отдают ресурс парой функций: `open` и `close`. Обёртка на шесть строк, и забыть уже нельзя.

```cpp run
#include <iostream>

int openRadio(int channel) {
    std::cout << "в эфире " << channel << '\n';
    return channel;
}
void closeRadio(int radio) { std::cout << "тишина на " << radio << '\n'; }

class Radio {
public:
    explicit Radio(int channel) : radio_(openRadio(channel)) {}
    ~Radio() { closeRadio(radio_); }
    Radio(const Radio&) = delete;
    Radio& operator=(const Radio&) = delete;

    int channel() const { return radio_; }

private:
    int radio_;
};

int main() {
    Radio news(7);
    std::cout << "слушаем " << news.channel() << '\n';
}
```

```text output
в эфире 7
слушаем 7
тишина на 7
```

**`= delete`** запрещает копию. Иначе две обёртки закрыли бы одно радио дважды: знакомая беда.

```quiz cpp-q-193
Обёртке не запретили копию, и кто-то написал `Radio second = news;`. Что будет?
- [ ] Откроется второе радио
- [x] Одно радио закроют два раза
- [ ] Ошибка компиляции
> Копия возьмёт тот же номер, а деструкторов станет два. Поэтому есть деструктор, думай и о копии.
```

```compare cpp
{
    std::ofstream log("log.txt");
    log << "чай\n";
} // закрыт здесь
=== c
FILE *log = fopen("log.txt", "w");
fputs("чай\n", log);
fclose(log);
> Закрыть надо на каждом пути, в том числе с ошибкой.
=== csharp
using var log = new StreamWriter("log.txt");
log.WriteLine("чай");
> Забудешь `using`, закроется неизвестно когда.
=== java
try (var log = new PrintWriter("log.txt")) { log.println("чай"); }
> Для этого класс реализует `AutoCloseable`.
=== kotlin
File("log.txt").printWriter().use { it.println("чай") }
> `use` закроет и при исключении.
=== python
with open("log.txt", "w") as log: log.write("чай\n")
> Свой класс пишет `__enter__` и `__exit__`.
=== go
log, _ := os.Create("log.txt")
defer log.Close()
> Срабатывает в конце функции, а не блока.
=== rust
let mut log = File::create("log.txt")?;
writeln!(log, "чай")?;
> То же самое, что в C++: деструктор зовётся `Drop`.
=== swift
let log = try FileHandle(forWritingTo: url)
defer { try? log.close() }
> `defer` работает на блок.
=== javascript typescript
using log = openLog('log.txt');
> `using` зовёт метод `Symbol.dispose`.
=== php
$log = fopen('log.txt', 'w');
> Закроется, когда переменная исчезнет.
```

```work
Правило нуля
Если поля класса сами умеют убирать за собой (`vector`, `string`, `unique_ptr`), деструктор писать **не надо**. Это «правило нуля», и ему следует почти весь код. Свой деструктор нужен только обёртке над чем-то низким: файлом, окном, текстурой.
```

## Что запомнить

- Занял в конструкторе, вернул в деструкторе.
- Деструктор сработает при `return` и при исключении.
- Пишешь деструктор, запрети или опиши копию.
