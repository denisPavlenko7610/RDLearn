# Наследование и virtual

Лифт, чайник и робот включаются по-разному, а кнопка одна: «включить». **Виртуальная функция** даёт общий вопрос, на который каждый тип отвечает сам.

## Архив Горизонта

Дельта послала всем устройствам команду «ПРЕДСТАВЬСЯ». Лифт сказал «третий этаж». Чайник сказал «буль». Рен тоже представился. Дельта внесла его в список устройств. Гарантия истекла.

## Один вопрос, разные ответы

```cpp run
#include <iostream>
#include <memory>
#include <vector>

class Device {
public:
    virtual ~Device() = default;
    virtual void start() const = 0;
};

class Lift : public Device {
public:
    void start() const override { std::cout << "еду\n"; }
};

class Kettle : public Device {
public:
    void start() const override { std::cout << "буль\n"; }
};

int main() {
    std::vector<std::unique_ptr<Device>> devices;
    devices.push_back(std::make_unique<Lift>());
    devices.push_back(std::make_unique<Kettle>());
    for (const auto& device : devices) device->start();
}
```

```text output
еду
буль
```

- `class Lift : public Device` значит «лифт это устройство».
- **`virtual`**: версию выбирают во время работы, по настоящему типу.
- **`= 0`**: своего ответа у `Device` нет. Такой класс **абстрактный**, создать его нельзя.
- **`override`** просит компилятор проверить: я правда заменяю функцию родителя.

```diagram
Device <interface> | start() | общий вопрос

Lift <class> | едет | ответ лифта
Kettle <class> | булькает | ответ чайника
---
Lift => Device
Kettle => Device
---
1. Device: Код знает только про Device и зовёт start
2. Lift > Device: Внутри оказался лифт, работает его версия
3. Kettle > Device: А здесь чайник
> Добавишь `Robot`, и цикл в `main` менять не придётся.
```

## Забыли virtual

```predict cpp-q-211
В базовом классе нет слова `virtual`
---
#include <iostream>

struct Device {
    void start() const { std::cout << "устройство\n"; }
};

struct Kettle : Device {
    void start() const { std::cout << "буль\n"; }
};

int main() {
    Kettle kettle;
    const Device& device = kettle;
    device.start();
    kettle.start();
}
= устройство
= буль
> Без `virtual` версию выбирает тип переменной, а не вещи. Напиши `override`, и компилятор сразу скажет, что заменять нечего.
```

## Опечатка, которую ловит override

```cpp run broken
#include <iostream>

struct Device {
    virtual ~Device() = default;
    virtual void start() const { std::cout << "устройство\n"; }
};

struct Lift : Device {
    void start() override { std::cout << "еду\n"; }
};

int main() {
    Lift lift;
    lift.start();
}
```

Не хватает `const`: для языка это **другая** функция. Без `override` программа собралась бы и молча работала неправильно.

```quiz cpp-q-212
Зачем базовому классу `virtual ~Device()`?
- [ ] Так быстрее
- [x] Чтобы `delete` через `Device*` позвал деструктор настоящего типа
- [ ] Без него нельзя наследовать
> Без него удаление лифта через адрес устройства это UB: деструктор лифта не вызовется, и его поля не уберут.
```

## Срезка

Положи лифт в переменную типа `Device`, и всё лифтовое отрежет. Останется голое устройство.

```bug cpp-q-213
Где отрезало лифт?
---
std::vector<Device> devices; <-
Lift lift;
devices.push_back(lift);
devices[0].start();
> Элементы такого списка имеют размер `Device`, лифт туда не влезет. Держи указатели: `std::vector<std::unique_ptr<Device>>`.
```

## Без родства

Набор типов известен заранее? Тогда есть **`std::variant`**: коробка, в которой лежит одно из перечисленного.

```cpp run
#include <iostream>
#include <variant>
#include <vector>

struct Lift { int floor; };
struct Kettle { int liters; };
using Device = std::variant<Lift, Kettle>;

void start(const Lift& lift) { std::cout << "еду на " << lift.floor << '\n'; }
void start(const Kettle& kettle) { std::cout << "грею " << kettle.liters << " л\n"; }

int main() {
    std::vector<Device> devices{Lift{3}, Kettle{2}};
    for (const auto& device : devices) {
        std::visit([](const auto& real) { start(real); }, device);
    }
}
```

```text output
еду на 3
грею 2 л
```

Ни кучи, ни `virtual`. А забытый тип не даст программе собраться.

```compare cpp
struct Device { virtual void start() const = 0; };
struct Lift : Device { void start() const override; };
=== c
struct device { void (*start)(const struct device *); };
> Таблицу функций заводят сами. Примерно это C++ и делает внутри.
=== csharp
interface IDevice { void Start(); }
class Lift : IDevice { public void Start() { } }
> Тоже нужны `virtual` и `override`, если заменяешь метод класса.
=== java
interface Device { void start(); }
class Lift implements Device { public void start() { } }
> Все методы виртуальные, слово не нужно.
=== kotlin
interface Device { fun start() }
class Lift : Device { override fun start() { } }
> `override` обязателен.
=== swift
protocol Device { func start() }
struct Lift: Device { func start() { } }
> Протокол подходит и структурам.
=== rust
trait Device { fn start(&self); }
impl Device for Lift { fn start(&self) { } }
> Наследования нет. Выбор во время работы просят словом `dyn`.
=== go
type Device interface{ Start() }
func (l Lift) Start() { }
> Объявлять родство не надо: хватит подходящих методов.
=== python
class Lift:
    def start(self): ...
> Подойдёт любой объект с `start`. Проверка только при вызове.
=== javascript typescript
class Lift { start() { } }
> TypeScript сверит форму, а не имя.
=== php
interface Device { public function start(): void; }
final class Lift implements Device { public function start(): void {} }
> Все методы виртуальные.
```

```work
Сколько стоит virtual
Вызов идёт через таблицу: один лишний переход по адресу. Для кнопки в меню это ничто. А для ста тысяч частиц на кадр уже заметно, и их хранят простыми структурами в одном `vector`. В Unreal Engine наследование повсюду: твой персонаж заменяет `BeginPlay` и `Tick` словом `override`.
```

## Что запомнить

- `virtual` в базовом классе, `override` в наследнике.
- Базовому классу нужен `virtual` деструктор.
- Разные типы вместе держи через указатель, иначе срежет.
