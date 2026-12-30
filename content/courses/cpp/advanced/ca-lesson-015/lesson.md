# Задачи: future и отмена

Поток ничего не возвращает: `join` дождался, а где ответ? **`std::future`** это обещание ответа. Заберёшь, когда будет готов.

## Архив Горизонта

Иона попросила воздух проверить и сказать. Проверили. Не сказали. Через год нашли записку «всё хорошо, дышите». Мы дышали и так, но без уверенности.

## async и future

```cpp run
#include <future>
#include <iostream>

int measure(int room) {
    return 20 + room;
}

int main() {
    auto first = std::async(std::launch::async, measure, 1);
    auto second = std::async(std::launch::async, measure, 2);
    std::cout << "замеряю\n";
    std::cout << first.get() + second.get() << '\n';
}
```

```text output
замеряю
43
```

- **`std::async`** запускает функцию отдельно и сразу отдаёт `future`.
- **`get()`** ждёт и забирает ответ. Второй раз забрать нельзя.
- `std::launch::async` пишут явно: без него работа может начаться только на `get()`.

Ошибка тоже доедет:

```cpp run
#include <future>
#include <iostream>
#include <stdexcept>

int main() {
    auto answer = std::async(std::launch::async, []() -> int { throw std::runtime_error("датчик молчит"); });
    try {
        std::cout << answer.get() << '\n';
    } catch (const std::runtime_error& error) {
        std::cout << "поймали: " << error.what() << '\n';
    }
}
```

```text output
поймали: датчик молчит
```

В обычном потоке такое исключение уронило бы программу. Здесь оно ждёт внутри `future`.

```bug ca-q-151
Две проверки по секунде, а вместе выходит две секунды. Почему?
---
std::async(std::launch::async, checkAir); <-
std::async(std::launch::async, checkWater);
std::cout << "готово\n";
> `future` никто не сохранил, и он умирает на той же строке. А деструктор `future` от `async` **ждёт** конца работы. Сохрани в переменную.
```

## Обещание руками

**`std::promise`** это другой конец той же трубки: кто-то кладёт ответ, кто-то ждёт.

```cpp run
#include <future>
#include <iostream>
#include <string>
#include <thread>

int main() {
    std::promise<std::string> letter;
    std::future<std::string> mailbox = letter.get_future();
    std::jthread postman([&] { letter.set_value("дышите"); });
    std::cout << mailbox.get() << '\n';
}
```

```text output
дышите
```

Так превращают в `future` чужой код с колбэками: в колбэке зовут `set_value`.

```pairs ca-q-152
Соедини инструмент и работу
`std::async` = запусти функцию и дай её ответ
`std::promise` = я сам положу ответ, когда узнаю
`std::packaged_task` = функция, которая кладёт ответ в `future`: удобно для очереди пула
`std::shared_future` = один ответ для нескольких ждущих
> Все трое отдают `future`, разница только в том, кто выполняет работу.
```

## Остановить вежливо

Убить поток снаружи нельзя: он мог держать замок. Его **просят**, а он сам решает, где удобно выйти.

```cpp run
#include <chrono>
#include <iostream>
#include <stop_token>
#include <thread>

using namespace std::chrono_literals;

int main() {
    std::jthread guard([](std::stop_token stop) {
        int checks = 0;
        while (!stop.stop_requested()) {
            ++checks;
            std::this_thread::sleep_for(10ms);
        }
        std::cout << "проверок: " << checks << '\n';
    });
    std::this_thread::sleep_for(35ms);
    guard.request_stop();
    std::cout << "прошу закончить\n";
}
```

```text output
прошу закончить
проверок: 4
```

`jthread` передаёт функции **`stop_token`** сам, а в деструкторе просит остановиться и ждёт.

```quiz ca-q-153
Поток спит на `condition_variable` и флаг не проверяет. Как его разбудить для остановки?
- [ ] Никак, только ждать
- [x] Взять `condition_variable_any`: её `wait` принимает `stop_token`
- [ ] Удалить объект `jthread`
> `bell.wait(lock, stop, условие)` проснётся и от звонка, и от просьбы остановиться.
```

```compare cpp
auto answer = std::async(std::launch::async, measure, 1);
std::cout << answer.get();
=== c
pthread_join(worker, &answer);
> Ответ это указатель, остальное руками.
=== csharp
var answer = await Task.Run(() => Measure(1), cancel);
> Просьба остановиться: `CancellationToken`.
=== java
int answer = pool.submit(() -> measure(1)).get();
> Останавливают через `interrupt()`.
=== kotlin
val answer = async { measure(1) }.await()
> Отмена родителя отменяет детей.
=== swift
async let answer = measure(1)
> Внутри проверяют `Task.isCancelled`.
=== rust
let answer = thread::spawn(|| measure(1)).join();
> `join` вернёт и ответ, и панику.
=== go
ctx, cancel := context.WithTimeout(ctx, time.Second)
> Ответ приходит через канал, отмена через `context`.
=== python
answer = pool.submit(measure, 1).result()
> Исключение тоже доедет.
=== javascript typescript
const answer = await measure(1, {signal: controller.signal});
> `Promise` и `AbortController`.
=== php
$response = $http->requestAsync('GET', $url)->wait();
> Обещания есть в библиотеках, например в Guzzle.
```

```work
Пул, а не async
`std::async` заводит поток на каждый вызов, поэтому в большом проекте стоит свой пул или библиотека: oneTBB, Taskflow, `std::execution` из C++26. А у любой долгой работы обязаны быть две вещи: способ **остановить** и **предел времени**. Проверь по `answer.wait_for(2s)`.
```

## Что запомнить

- `future.get()` ждёт, отдаёт ответ и бросает чужую ошибку.
- `future` от `async` надо сохранить.
- Поток не убивают, а просят через `stop_token`.
