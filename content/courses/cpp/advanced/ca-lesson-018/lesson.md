# Профилировщик

Программа тормозит, и у каждого есть мнение почему. Почти всегда неверное. **Профилировщик** смотрит на живую программу и говорит, где она проводит время.

## Архив Горизонта

Тимур решил копать быстрее и купил острую лопату. Не помогло. Засекли время: копает он час, а шесть часов ищет лопату. Лопату привязали. Теперь он ищет верёвку.

## Сначала замер

```cpp run
#include <chrono>
#include <iostream>
#include <string>

class Timer {
public:
    explicit Timer(std::string name) : name_(std::move(name)) {}
    ~Timer() {
        auto time = std::chrono::steady_clock::now() - start_;
        bool isQuick = time < std::chrono::seconds(5);
        std::cout << name_ << ": " << (isQuick ? "быстро" : "долго") << '\n';
    }

private:
    std::string name_;
    std::chrono::steady_clock::time_point start_ = std::chrono::steady_clock::now();
};

int main() {
    Timer timer("копаем");
    long long earth = 0;
    for (int i = 0; i < 100'000; ++i) earth += i;
    std::cout << earth << '\n';
}
```

```text output
4999950000
копаем: быстро
```

- **`steady_clock`** не прыгает, когда человек переводит часы. Для замеров берут только её.
- Меряют в **Release** (`-O2`), иначе узнаешь скорость отладочной сборки.
- Меряют несколько раз и берут медиану: первый запуск всегда медленнее.

```bug ca-q-181
Замер показывает ноль миллисекунд при любой работе. Какая строка виновата?
---
auto start = std::chrono::steady_clock::now();
for (int i = 0; i < 1'000'000; ++i) std::sqrt(i); <-
auto time = std::chrono::steady_clock::now() - start;
> Ответ никому не нужен, и с `-O2` компилятор выкинул цикл целиком. Результат надо использовать: сложить и напечатать.
```

## Два вида профилировщиков

- **Выборочный** тысячу раз в секунду спрашивает «ты где?». Почти не мешает. `perf`, Instruments, VTune, профилировщик Visual Studio.
- **Инструментальный** ставит отметки в коде и рисует ленту кадра. Для игр это Tracy и Unreal Insights.

Ответы собирают в **flame graph**: чем шире полоса, тем дольше внутри.

```text
main 100%
├── update 82%
│   ├── findPath 71%
│   │   └── std::vector::vector 48%
│   └── moveRobots 11%
└── render 18%
```

```quiz ca-q-182
Что чинить первым?
- [ ] `render`: рисование всегда медленное
- [ ] `moveRobots`, там сложный код
- [x] Копии вектора внутри `findPath`: это почти половина всего
> Даже бесплатный `moveRobots` ускорил бы программу лишь на 11%. А копия часто лечится одним знаком `&`.
```

## Обычные виновники

Не хитрые формулы, а лишняя работа: копии, выделения памяти, поиск в списке внутри цикла.

```cpp run
#include <iostream>
#include <string>
#include <vector>

struct Map {
    Map() = default;
    Map(const Map&) { ++copies; }
    std::vector<int> cells = std::vector<int>(1000);
    static inline int copies = 0;
};

int slow(Map map, int cell) { return map.cells[cell]; }
int quick(const Map& map, int cell) { return map.cells[cell]; }

int main() {
    Map map;
    for (int i = 0; i < 500; ++i) slow(map, i);
    std::cout << "копий: " << Map::copies << '\n';
    Map::copies = 0;
    for (int i = 0; i < 500; ++i) quick(map, i);
    std::cout << "копий: " << Map::copies << '\n';
}
```

```text output
копий: 500
копий: 0
```

```pairs ca-q-183
Соедини симптом и лекарство
полоса `operator new` на треть экрана = `reserve` или один буфер на всё время
копия вектора в аргументе = `const std::vector<int>&` или `std::span`
поиск в `vector` внутри цикла = `unordered_set` или сортировка один раз
время в ожидании мьютекса = меньше работы под замком
> Ни одно лекарство не требует ассемблера.
```

```order ca-q-184
Как ускоряют по-взрослому
1. Записать цель: кадр не дольше 16 мс
2. Замерить и найти самую широкую полосу
3. Поменять одну вещь
4. Замерить снова и сравнить
> Поменял три вещи сразу, и непонятно, которая помогла, а которая навредила.
```

```compare cpp
perf record ./robot && perf report
=== c rust
perf record ./robot
> Для Rust есть `cargo flamegraph`.
=== csharp
dotnet-trace collect -- ./Robot
> Мелкие замеры делают через BenchmarkDotNet.
=== java kotlin
java -XX:+FlightRecorder -jar robot.jar
> JFR и async-profiler, мелкое через JMH.
=== swift
xctrace record --template 'Time Profiler' --launch ./robot
> Instruments.
=== go
go tool pprof cpu.out
> Встроен, бенчмарки пишут рядом с тестами.
=== python
python -m cProfile robot.py
> На живой программе работает py-spy.
=== javascript typescript
node --cpu-prof robot.js
> В браузере вкладка Performance.
=== php
xdebug.mode=profile
> На рабочем сервере берут Excimer или Blackfire.
```

```work
Замер на сервере сборки
Скорость теряется по проценту за коммит, и глазом этого не видно. Поэтому важные места меряют **Google Benchmark** на каждый коммит и сравнивают с прошлым. А в играх у каждой системы есть бюджет: физике 3 мс, искусственному интеллекту 2, и нарушителя видно сразу.
```

## Что запомнить

- Сначала замер, потом мнение.
- Меряй Release и используй результат.
- Лечи самую широкую полосу и по одной.
