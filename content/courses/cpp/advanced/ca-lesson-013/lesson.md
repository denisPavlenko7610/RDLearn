# Ждать сигнала

Повар готовит, официант ждёт. Спрашивать «готово?» миллион раз в секунду значит греть процессор зря. **`condition_variable`** даёт поспать до звонка.

## Архив Горизонта

Сэм поставил на кухне колокольчик. Звенит, значит, готово. Чайки выучили звук за день. Теперь на звон прилетает сорок клиентов, и ни один не платит.

## Спать и проснуться

```cpp run
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <string>
#include <thread>

int main() {
    std::mutex door;
    std::condition_variable bell;
    std::string dish;

    std::jthread waiter([&] {
        std::unique_lock lock(door);
        std::cout << "жду\n";
        bell.wait(lock, [&] { return !dish.empty(); });
        std::cout << "несу " << dish << '\n';
    });
    std::jthread cook([&] {
        {
            std::scoped_lock lock(door);
            dish = "суп";
            std::cout << "готово\n";
        }
        bell.notify_one();
    });
}
```

```text output
жду
готово
несу суп
```

- **`wait`** открывает замок, засыпает, а проснувшись, закрывает его снова. Поэтому нужен `unique_lock`: его можно открыть и закрыть.
- Лямбда это **условие**. Проснулся, но условие неверно, спи дальше.
- **`notify_one`** будит одного, `notify_all` всех.

```order ca-q-131
Что происходит внутри `bell.wait(lock, условие)`?
1. Проверить условие, и если верно, сразу идти дальше
2. Открыть замок и заснуть
3. Проснуться от звонка и закрыть замок
4. Проверить условие ещё раз
> Без второго пункта повар никогда не вошёл бы на кухню: замок держал бы спящий.
```

## Почему без условия нельзя

Звонок никто не хранит. Позвонили, пока ты не спал, и всё, больше не позвонят.

```cpp run crash
#include <condition_variable>
#include <iostream>
#include <mutex>

int main() {
    std::mutex door;
    std::condition_variable bell;
    bell.notify_one();
    std::unique_lock lock(door);
    std::cout << "засыпаю\n";
    bell.wait(lock);
    std::cout << "проснулся\n";
}
```

А ещё поток иногда просыпается **сам**, без звонка. Это разрешено правилами и называется ложным пробуждением. Условие спасает от обеих бед.

```quiz ca-q-132
Блюдо приготовили **до** того, как официант дошёл до `wait` с условием. Что будет?
- [ ] Проспит вечно: звонок уже был
- [x] Пойдёт дальше сразу: условие верно
- [ ] Ошибка сборки
> Важно состояние, а не звонок. Звонок только говорит «посмотри ещё раз».
```

## Очередь с замком

Так связаны почти все потоки в мире: один кладёт, другой берёт.

```cpp run
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <string>
#include <thread>

class Orders {
public:
    void push(std::string dish) {
        {
            std::scoped_lock lock(door_);
            dishes_.push(std::move(dish));
        }
        bell_.notify_one();
    }
    void close() {
        {
            std::scoped_lock lock(door_);
            isClosed_ = true;
        }
        bell_.notify_all();
    }
    std::optional<std::string> pop() {
        std::unique_lock lock(door_);
        bell_.wait(lock, [this] { return isClosed_ || !dishes_.empty(); });
        if (dishes_.empty()) return std::nullopt;
        std::string dish = std::move(dishes_.front());
        dishes_.pop();
        return dish;
    }

private:
    std::mutex door_;
    std::condition_variable bell_;
    std::queue<std::string> dishes_;
    bool isClosed_ = false;
};

int main() {
    Orders orders;
    std::jthread waiter([&] {
        while (auto dish = orders.pop()) std::cout << "несу " << *dish << '\n';
        std::cout << "кухня закрыта\n";
    });
    orders.push("суп");
    orders.push("чай");
    orders.close();
}
```

```text output
несу суп
несу чай
кухня закрыта
```

`close()` нужен, чтобы закончить: иначе официант ждал бы вечно, и `jthread` вместе с ним.

```bug ca-q-133
После `close()` два официанта из трёх продолжают спать. Какая строка виновата?
---
void close() {
    std::scoped_lock lock(door_);
    isClosed_ = true;
    bell_.notify_one(); <-
}
> Об окончании должны узнать **все**: нужен `notify_all`.
```

```compare cpp
bell.wait(lock, [&] { return !dishes.empty(); });
=== c
while (count == 0) pthread_cond_wait(&bell, &door);
> Условие проверяют в `while` руками.
=== csharp
await foreach (var dish in channel.Reader.ReadAllAsync()) { }
> Готовая очередь: `Channel<T>`.
=== java
String dish = queue.take();
> `BlockingQueue` ждёт сама.
=== kotlin
for (dish in channel) serve(dish)
> `Channel` закрывают через `close()`.
=== swift
for await dish in orders { serve(dish) }
> `AsyncStream`.
=== rust
for dish in receiver { serve(dish); }
> Канал `mpsc` закроется, когда пропадёт отправитель.
=== go
for dish := range dishes { serve(dish) }
> Канал встроен в язык.
=== python
dish = queue.get()
> `queue.Queue`, ждёт сама.
=== javascript typescript
worker.onmessage = ({data}) => serve(data);
> Очередь сообщений уже внутри.
=== php
$redis->blPop(['orders'], 0);
> Очередь держат снаружи, например в Redis.
```

```work
Очередь с потолком
Повар быстрее официанта, и очередь растёт, пока не съест память. Поэтому у рабочей очереди есть **предел**, и `push` тоже ждёт: второй звонок «место освободилось». В C++20 для простых случаев есть готовое: `std::counting_semaphore` считает места, `std::latch` ждёт, пока все соберутся.
```

## Что запомнить

- `wait` всегда с условием.
- Менять состояние под замком, звонить после.
- Закрытие очереди будит всех.
