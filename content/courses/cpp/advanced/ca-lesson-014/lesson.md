# Атомики и порядок памяти

Ради одного счётчика замок великоват. **Атомарная** переменная меняется одним неделимым действием, и никто не увидит её на полпути.

## Архив Горизонта

На входе счётчик посетителей. Двое вошли сразу, он показал одного. Мы неделю искали второго. Он сидел в кафе и не знал, что его нет.

## std::atomic

```cpp run
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

int main() {
    std::atomic<int> visitors = 0;
    {
        std::vector<std::jthread> doors;
        for (int door = 0; door < 4; ++door)
            doors.emplace_back([&] { for (int i = 0; i < 500; ++i) ++visitors; });
    }
    std::cout << visitors << '\n';
}
```

```text output
2000
```

`++visitors` это одна команда процессора. Гонки нет, замка нет.

```bug ca-q-141
Счётчик атомарный, а место всё равно продали дважды. Где дыра?
---
std::atomic<int> seats = 1;
bool buy() {
    if (seats > 0) { <-
        --seats;
        return true;
    }
    return false;
}
> Каждое действие неделимо, а пара «проверил и уменьшил» нет. Между ними успеет второй покупатель.
```

## Проверить и поменять разом

```cpp run
#include <atomic>
#include <iostream>
#include <thread>
#include <vector>

std::atomic<int> seats = 3;

bool buy() {
    int seen = seats;
    while (seen > 0)
        if (seats.compare_exchange_weak(seen, seen - 1)) return true;
    return false;
}

int main() {
    std::atomic<int> sold = 0;
    {
        std::vector<std::jthread> buyers;
        for (int i = 0; i < 8; ++i) buyers.emplace_back([&] { if (buy()) ++sold; });
    }
    std::cout << sold << ' ' << seats << '\n';
}
```

```text output
3 0
```

**`compare_exchange`** говорит: «если там всё ещё `seen`, поставь `seen - 1`». Кто-то успел раньше, в `seen` ложится новое значение, и пробуем снова. Это **CAS**, основа всего кода без замков.

```order ca-q-142
Осталось одно место, покупают двое. Что делает CAS?
1. Оба прочитали `seen = 1`
2. Первый сравнил: там 1, поставил 0, купил
3. Второй сравнил: там уже 0, а не 1, отказ
4. Второй получил `seen = 0` и вышел из цикла
> Проиграть не страшно: проигравший узнаёт свежее значение.
```

## Кто кого видит

Компилятор и процессор **переставляют** действия ради скорости. В одном потоке этого не заметить, а сосед может увидеть «готово» раньше самих данных.

```cpp run
#include <atomic>
#include <iostream>
#include <string>
#include <thread>

int main() {
    std::string letter;
    std::atomic<bool> isReady = false;
    std::jthread writer([&] {
        letter = "кофе остыл";
        isReady.store(true, std::memory_order_release);
    });
    while (!isReady.load(std::memory_order_acquire)) std::this_thread::yield();
    std::cout << letter << '\n';
}
```

```text output
кофе остыл
```

- **`release`**: всё, что я сделал до этой записи, готово.
- **`acquire`**: увидел запись, значит, вижу и всё, что было до неё.

Замени оба на `relaxed`, и это уже гонка: порядок для `letter` никто не обещал.

```cpp run crash
#include <atomic>
#include <iostream>
#include <thread>

int main() {
    int cups = 0;
    std::atomic<bool> isReady = false;
    std::jthread writer([&] {
        cups = 5;
        isReady.store(true, std::memory_order_relaxed);
    });
    while (!isReady.load(std::memory_order_relaxed)) std::this_thread::yield();
    std::cout << cups << '\n';
}
```

```pairs ca-q-143
Соедини порядок и обещание
`memory_order_relaxed` = неделимо, а о соседних данных ни слова
`memory_order_release` = всё, что было до меня, можно показывать
`memory_order_acquire` = вижу всё, что показали
`memory_order_seq_cst` = единый порядок для всех, стоит по умолчанию
> Не уверен, не пиши ничего: выберется самый строгий.
```

```quiz ca-q-144
Счётчик скачиваний только растёт, и его читают раз в минуту для отчёта. Какой порядок подойдёт?
- [x] `relaxed`: важно лишь само число
- [ ] `acquire` и `release` обязательны
- [ ] Нужен мьютекс
> Счётчик никого ни о чём не предупреждает, других данных за ним нет.
```

```compare cpp
std::atomic<int> visitors = 0;
visitors.fetch_add(1);
=== c
atomic_fetch_add(&visitors, 1);
> `<stdatomic.h>`, правила те же.
=== csharp
Interlocked.Increment(ref visitors);
> Для флага есть `Volatile.Read` и `Volatile.Write`.
=== java
visitors.incrementAndGet();
> `AtomicInteger`. Флаг помечают `volatile`.
=== kotlin
visitors.incrementAndFetch()
> `AtomicInt` из стандартной библиотеки.
=== swift
visitors.wrappingAdd(1, ordering: .relaxed)
> Модуль `Synchronization`, порядок пишут всегда.
=== rust
visitors.fetch_add(1, Ordering::Relaxed);
> Порядок пишут всегда, правила взяты из C++.
=== go
visitors.Add(1)
> `atomic.Int64`, порядок всегда строгий.
=== javascript typescript
Atomics.add(shared, 0, 1);
> Только для общей памяти работников.
=== python
with door: visitors += 1
> Атомиков нет, берут замок.
=== php
$redis->incr('visitors');
> Счётчик держат в Redis: там он неделим.
```

```work
Сначала замок
Код без замков пишут и проверяют неделями, а выигрыш бывает нулевой. Порядок такой: мьютекс, замер, и только если он мешает, атомик. Счётчик, флаг остановки, указатель на свежие настройки, вот обычные места для него. Очередь без замков берут готовую.
```

## Что запомнить

- Атомик делает неделимым одно действие, а не два.
- Проверить и поменять: `compare_exchange`.
- `release` показывает, `acquire` видит.
