# Мьютекс и scoped_lock

Иногда делиться всё-таки надо: общий журнал, склад, счёт. **Мьютекс** это замок: внутрь заходит один, остальные ждут у двери.

## Архив Горизонта

В мастерской один туалет и табличка «занято». Кай повесил табличку и ушёл обедать. Лада написала инструкцию из девяти пунктов. Первый: «выходя, сними табличку». Остальные восемь тоже.

## Замок

```cpp run
#include <iostream>
#include <mutex>
#include <thread>

int main() {
    int earth = 0;
    std::mutex door;
    auto dig = [&] {
        for (int i = 0; i < 1000; ++i) {
            std::scoped_lock lock(door);
            ++earth;
        }
    };
    {
        std::jthread left(dig), right(dig);
    }
    std::cout << earth << '\n';
}
```

```text output
2000
```

**`std::scoped_lock`** закрывает замок при создании и открывает в деструкторе. Вышел через `return` или исключение, замок всё равно откроется. Руками `lock()` и `unlock()` почти не пишут.

```quiz ca-q-121
Поток A держит `door`. Что делает поток B, дойдя до `scoped_lock lock(door)`?
- [x] Стоит и ждёт, пока A откроет
- [ ] Пропускает строку и идёт дальше
- [ ] Отбирает замок
> Ждущий поток спит и процессор не ест. Но и работы не делает, поэтому под замком держат как можно меньше.
```

## Данные и замок живут вместе

```cpp run
#include <iostream>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

class Journal {
public:
    void write(std::string line) {
        std::scoped_lock lock(door_);
        lines_.push_back(std::move(line));
    }
    std::vector<std::string> read() const {
        std::scoped_lock lock(door_);
        return lines_;
    }

private:
    mutable std::mutex door_;
    std::vector<std::string> lines_;
};

int main() {
    Journal journal;
    {
        std::jthread kai([&] { journal.write("ушёл обедать"); });
        std::jthread lada([&] { journal.write("сними табличку"); });
    }
    for (const auto& line : journal.read()) std::cout << line << '\n';
}
```

```text output
ушёл обедать
сними табличку
```

- `mutable` разрешает закрыть замок внутри `const` метода.
- `read` отдаёт **копию**. Отдай ссылку, и читать её будут уже без замка.

```bug ca-q-122
Замок стоит, а гонка всё равно есть. Где дыра?
---
class Journal {
public:
    const std::vector<std::string>& read() const {
        std::scoped_lock lock(door_);
        return lines_; <-
    }
};
> Замок открылся на выходе, а ссылка осталась. Дальше её читают без защиты.
```

## Взаимная блокировка

Два замка, и потоки берут их в разном порядке. Каждый держит один и ждёт второй. Навсегда.

```cpp run crash
#include <chrono>
#include <mutex>
#include <thread>

int main() {
    std::mutex saw;
    std::mutex hammer;
    std::jthread ren([&] {
        std::scoped_lock first(saw);
        std::this_thread::sleep_for(std::chrono::milliseconds(1));
        std::scoped_lock second(hammer);
    });
    std::jthread kai([&] {
        std::scoped_lock first(hammer);
        std::this_thread::sleep_for(std::chrono::milliseconds(1));
        std::scoped_lock second(saw);
    });
}
```

Лекарство простое: взять оба **сразу**. `scoped_lock` сам выберет безопасный порядок.

```fill ca-q-123
Взять пилу и молоток так, чтобы не застрять
---
[[std::scoped_lock tools(saw, hammer);|std::scoped_lock tools(saw); std::scoped_lock more(hammer);]]
> Второй вариант безопасен, только пока **все** берут в этом порядке. Первому всё равно, кто как берёт.
```

```pairs ca-q-124
Соедини замок и случай
`std::scoped_lock` = обычный выбор, один замок или несколько
`std::unique_lock` = нужно отпустить раньше или ждать сигнала
`std::shared_mutex` = читают часто, пишут редко
`std::recursive_mutex` = почти всегда знак, что класс пора разобрать
> С `shared_mutex` читатели берут `std::shared_lock` и не мешают друг другу.
```

```compare cpp
std::scoped_lock lock(door);
++earth;
=== c
pthread_mutex_lock(&door);
earth++;
pthread_mutex_unlock(&door);
> Забыл открыть, и всё встало.
=== csharp
lock (door) { earth++; }
> Объект для замка: `Lock` из .NET 9.
=== java
synchronized (door) { earth++; }
> Замок есть у каждого объекта.
=== kotlin
door.withLock { earth++ }
> Для корутин свой `Mutex`.
=== swift
actor Counter { var earth = 0 }
> Актор впускает по одному сам.
=== rust
*earth.lock().unwrap() += 1;
> Данные лежат внутри замка, мимо не пройти.
=== go
door.Lock()
defer door.Unlock()
> `defer` откроет на выходе.
=== python
with door: earth += 1
> `threading.Lock`.
=== javascript typescript
Atomics.add(shared, 0, 1);
> Нужно, только если работники делят `SharedArrayBuffer`.
=== php
flock($file, LOCK_EX);
> Процессы делят файлы, их и запирают.
```

```work
Под замком не ходят в гости
Пока замок закрыт, нельзя читать файл, ждать сеть и звать чужую функцию: она может взять тот же замок, и ты застрянешь. Скопировал, открыл, потом работай. Если замок стал узким местом, это видно в профилировщике по времени ожидания.
```

## Что запомнить

- Замок берёт `scoped_lock`, а не руки.
- Данные и их замок прячут в один класс.
- Несколько замков берут одной строкой.
