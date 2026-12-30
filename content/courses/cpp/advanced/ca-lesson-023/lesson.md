# Пул объектов

Тысяча пуль в секунду это тысяча `new` и тысяча `delete`. Память дробится, кадр дёргается. **Пул** заводит все пули заранее и выдаёт их по кругу.

## Архив Горизонта

На празднике кончились тарелки. Лада предложила мыть. Тишина. Гениально, сказал Арсен. Так у нас появились посудомойка, пул тарелок и Рен, который моет.

## Простой пул

```cpp run
#include <iostream>
#include <vector>

struct Bullet {
    int x = 0;
    bool isActive = false;
};

class Pool {
public:
    explicit Pool(int size) : bullets_(size) {
        for (int i = size - 1; i >= 0; --i) free_.push_back(i);
    }
    int take() {
        if (free_.empty()) return -1;
        int index = free_.back();
        free_.pop_back();
        bullets_[index] = {0, true};
        return index;
    }
    void give(int index) {
        bullets_[index].isActive = false;
        free_.push_back(index);
    }

private:
    std::vector<Bullet> bullets_;
    std::vector<int> free_;
};

int main() {
    Pool pool(2);
    int first = pool.take();
    int second = pool.take();
    std::cout << first << ' ' << second << ' ' << pool.take() << '\n';
    pool.give(first);
    std::cout << pool.take() << '\n';
}
```

```text output
0 1 -1
0
```

- Список свободных номеров **`free_`** отвечает «кого взять» мгновенно, без поиска.
- Взяли, значит, **сбросили** состояние. Иначе новая пуля помнит жизнь старой.

```bug ca-q-231
Новая пуля иногда рождается посреди экрана и сразу исчезает. Какая строка виновата?
---
int take() {
    int index = free_.back();
    free_.pop_back();
    bullets_[index].isActive = true; <-
    return index;
}
> Включили, но не обнулили: у пули старое место и старое время жизни. Пишут `bullets_[index] = Bullet{…}` целиком.
```

```quiz ca-q-232
Пул кончился. Что **не** подходит для пуль в стрелялке?
- [ ] Не стрелять
- [ ] Забрать самую старую
- [x] Молча удвоить пул посреди боя
> Рост посреди боя это тот самый рывок, ради которого пул и заводили. Размер подбирают по замерам с запасом.
```

## Чужая пуля под старым номером

Враг запомнил: «в меня летит пуля номер 3». Пуля попала в стену, номер 3 получила **другая**. Враг уклоняется не от той.

Лекарство это **поколение**: при каждом возврате номер места стареет, и старая ссылка перестаёт подходить.

```cpp run
#include <iostream>
#include <vector>

struct Handle {
    int index = 0;
    int generation = 0;
};

class Bullets {
public:
    Handle spawn() { return {0, generations_[0]}; }
    void kill(Handle handle) {
        if (isAlive(handle)) ++generations_[handle.index];
    }
    bool isAlive(Handle handle) const { return generations_[handle.index] == handle.generation; }

private:
    std::vector<int> generations_ = std::vector<int>(1, 1);
};

int main() {
    Bullets bullets;
    Handle old = bullets.spawn();
    std::cout << bullets.isAlive(old);
    bullets.kill(old);
    Handle fresh = bullets.spawn();
    std::cout << bullets.isAlive(old) << bullets.isAlive(fresh) << '\n';
}
```

```text output
101
```

Место одно, а поколения разные. Так устроены `Entity` в Unity и `TWeakObjectPtr` в Unreal.

```order ca-q-233
Жизнь номера 3
1. Выдали пулю 3, поколение 1
2. Враг запомнил ссылку «3, поколение 1»
3. Пуля погибла, поколение места стало 2
4. Выдали новую пулю 3, поколение 2
5. Враг спросил про «3, поколение 1» и узнал, что её нет
> Указатель сказал бы, что всё в порядке, и показал бы на чужую пулю.
```

## Готовое в библиотеке

Не нужна сложность, хватит **своего запаса памяти** на кадр:

```cpp run
#include <array>
#include <cstddef>
#include <iostream>
#include <memory_resource>
#include <vector>

int main() {
    std::array<std::byte, 1024> buffer;
    std::pmr::monotonic_buffer_resource frame(buffer.data(), buffer.size());
    std::pmr::vector<int> hits(&frame);
    for (int i = 0; i < 10; ++i) hits.push_back(i * i);
    std::cout << hits.back() << '\n';
}
```

```text output
81
```

**`monotonic_buffer_resource`** берёт место из буфера и ничего не возвращает по одному: кадр закончился, выбросили всё разом.

```compare cpp
int index = pool.take();
pool.give(index);
=== c
int index = free_list[--free_count];
> Тот же список свободных мест.
=== csharp
var bullet = pool.Get(); pool.Release(bullet);
> `ObjectPool<T>` есть и в Unity, и в .NET.
=== java kotlin
Bullet bullet = pool.obtain(); pool.free(bullet);
> `Pool` из libGDX: сборщик мусора в игре тоже дёргает кадр.
=== swift
let bullet = pool.popLast() ?? Bullet()
> Массив в роли пула.
=== rust
let key = bullets.insert(Bullet::new());
> `slotmap` сразу с поколениями.
=== go
bullet := pool.Get().(*Bullet)
> `sync.Pool` может забыть объекты в любой момент.
=== python
bullet = pool.pop() if pool else Bullet()
> Нужен редко.
=== javascript typescript
const bullet = pool.pop() ?? new Bullet();
> Помогает реже звать сборщик мусора.
=== php
$connection = $pool->get();
> Так держат соединения, а не пули.
```

```work
Не пулом единым
Пул ради трёх врагов это лишний код с новыми ошибками. Заводят, когда профилировщик показал `operator new` в кадре: пули, искры, звуки, цифры урона. И обязательно следят в отладочной сборке, чтобы один номер не вернули дважды.
```

## Что запомнить

- Пул выдаёт заранее созданное, без `new` в кадре.
- При выдаче состояние обнуляют целиком.
- Ссылка это номер и поколение.
