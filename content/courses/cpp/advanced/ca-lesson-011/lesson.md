# Потоки: thread и jthread

Пока программа считает карту, кнопки не нажимаются. **Поток** это ещё один исполнитель внутри той же программы: он идёт по своему коду, а память у всех общая.

## Архив Горизонта

Тимур копал один. Дали помощника. Копают вдвоём, в одно ведро. Ведро считает землю дважды, теряет половину и увольняется. Так мы узнали слово «синхронизация».

## Запустить и дождаться

```cpp run
#include <iostream>
#include <string>
#include <thread>

void dig(const std::string& name, int meters) {
    for (int i = 1; i <= meters; ++i) std::cout << name << ' ' << i << '\n';
}

int main() {
    std::thread left(dig, "левый", 2);
    std::thread right(dig, "правый", 2);
    std::cout << "копаем\n";
    left.join();
    right.join();
    std::cout << "готово\n";
}
```

```text output
копаем
левый 1
левый 2
правый 1
правый 2
готово
```

- Поток получает функцию и её аргументы. Работать он может сразу.
- **`join()`** ждёт, пока поток закончит.
- В уроке потоки работают **по очереди**, поэтому вывод всегда один. На твоём компьютере строки перемешаются, и каждый раз по-разному.

Забыл `join`, и программа падает целиком:

```cpp run crash
#include <iostream>
#include <thread>

int main() {
    std::thread worker([] { std::cout << "работаю\n"; });
    std::cout << "ухожу\n";
}
```

## jthread ждёт сам

```cpp run
#include <iostream>
#include <thread>
#include <vector>

int main() {
    {
        std::vector<std::jthread> crew;
        for (int number = 1; number <= 3; ++number)
            crew.emplace_back([number] { std::cout << "робот " << number << '\n'; });
        std::cout << "бригада собрана\n";
    }
    std::cout << "все дома\n";
}
```

```text output
бригада собрана
робот 1
робот 2
робот 3
все дома
```

**`std::jthread`** делает `join` в деструкторе. Это RAII для потока, поэтому берут именно его.

```bug ca-q-111
Роботы печатают странные номера. Какая строка виновата?
---
for (int number = 1; number <= 3; ++number) {
    crew.emplace_back([&number] { <-
        std::cout << number << '\n';
    });
}
> Лямбда держит ссылку на переменную цикла, а цикл давно ушёл вперёд или закончился. Бери копию: `[number]`.
```

## Гонка данных

Два потока трогают одну переменную, хотя бы один пишет, и порядка между ними нет. Это **гонка данных**, а значит, неопределённое поведение.

```cpp run crash
#include <iostream>
#include <thread>

int main() {
    int earth = 0;
    {
        std::jthread left([&] { for (int i = 0; i < 1000; ++i) ++earth; });
        std::jthread right([&] { for (int i = 0; i < 1000; ++i) ++earth; });
    }
    std::cout << earth << '\n';
}
```

Здесь гонку находит проверка. Без неё программа напечатает 2000, или 1734, или 1002: `++earth` это не одно действие, а три.

```order ca-q-112
Было 5. Два потока делают `++earth`, а получилось 6. Как?
1. Левый прочитал 5
2. Правый тоже прочитал 5
3. Левый записал 6
4. Правый записал 6
> Один шаг пропал. Прочитать, прибавить, записать: между этими действиями может вклиниться кто угодно.
```

Самый простой способ избежать гонки: **не делиться**. Каждому своя часть, сложить после `join`.

```cpp run
#include <iostream>
#include <thread>
#include <vector>

int main() {
    std::vector<int> earth(2);
    {
        std::vector<std::jthread> crew;
        for (int side = 0; side < 2; ++side)
            crew.emplace_back([&earth, side] {
                int mine = 0;
                for (int i = 0; i < 1000; ++i) ++mine;
                earth[side] = mine;
            });
    }
    std::cout << earth[0] + earth[1] << '\n';
}
```

```text output
2000
```

```quiz ca-q-113
Два потока **читают** один `const` вектор. Это гонка?
- [x] Нет: никто не пишет
- [ ] Да, память ведь общая
- [ ] Да, если вектор большой
> Читать вместе можно сколько угодно. Гонка начинается с первого, кто пишет.
```

```compare cpp
std::jthread worker([] { dig(); });
=== c
pthread_create(&worker, NULL, dig, NULL);
pthread_join(worker, NULL);
> Есть и `<threads.h>`, но поддерживают его не везде.
=== csharp
await Task.Run(Dig);
> Потоки берут из общего пула.
=== java
Thread.startVirtualThread(() -> dig());
> Виртуальных потоков можно запустить миллион.
=== kotlin
launch(Dispatchers.Default) { dig() }
> Корутина, а не поток.
=== swift
async let result = dig()
> Гонку не пропустит компилятор.
=== rust
let worker = thread::spawn(|| dig());
> Код с гонкой не соберётся.
=== go
go dig()
> Дождаться помогает `sync.WaitGroup`.
=== python
with ThreadPoolExecutor() as pool: pool.submit(dig)
> Обычно за раз считает один поток из-за GIL, есть сборка без него.
=== javascript typescript
const worker = new Worker('dig.js');
> Память не общая, общаются сообщениями.
=== php
// обычно каждый запрос это отдельный процесс
> Потоков в языке почти не встретишь.
```

```work
Потоков столько, сколько ядер
Создать поток стоит десятки микросекунд, а каждый держит свой стек. Поэтому на мелкую работу новых потоков не заводят: держат **пул** из `std::thread::hardware_concurrency()` штук и кладут туда задачи. В играх так устроены job system в Unity и task graph в Unreal.
```

## Что запомнить

- `jthread` вместо `thread`: дождётся сам.
- Гонка: двое трогают, один пишет, порядка нет.
- Лучшая защита это не делиться данными.
