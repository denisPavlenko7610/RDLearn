# Функции

Один и тот же кусок в пяти местах это пять мест для ошибки. **Функция** даёт куску имя: написали раз, зовём сколько надо.

## Архив Горизонта

Дельта каждое утро объясняла лифту, как ехать на третий этаж. Полностью, с дверями. Однажды Рен сказал: «Назови это `goTo(3)`». Дельта посмотрела на него с уважением. Впервые.

## Вход и выход

```cpp run
#include <iostream>

int cost(int cups, int price) {
    return cups * price;
}

void greet(const char* name) {
    std::cout << "Привет, " << name << "!\n";
}

int main() {
    greet("Дельта");
    std::cout << cost(3, 50) << '\n';
}
```

```text output
Привет, Дельта!
150
```

- Перед именем стоит тип ответа. **`void`** значит «ответа нет».
- В скобках **параметры**: у каждого свой тип.
- **`return`** отдаёт ответ и сразу выходит из функции.

```pairs cpp-q-071
Что означает заголовок
int area(int w, int h) = берёт два числа, отдаёт число
void beep() = ничего не берёт и не отдаёт
bool isOpen(int door) = отвечает да или нет
double half(double x) = делит дробное
> По одной строке видно, как функцией пользоваться. Внутрь заглядывать не обязательно.
```

## Сначала объяви

Компилятор читает файл сверху вниз. Функция ниже `main` ему ещё незнакома.

```cpp run broken
#include <iostream>

int main() {
    std::cout << twice(21) << '\n';
}

int twice(int x) {
    return x * 2;
}
```

Поставь функцию выше. Или оставь наверху одно **объявление**, заголовок с точкой с запятой: `int twice(int x);`. Тело тогда может быть где угодно, даже в другом файле.

## Забытый return

```cpp run crash
#include <iostream>

int discount(int price) {
    if (price > 100) {
        return price / 10;
    }
}

int main() {
    std::cout << discount(200) << '\n';
    std::cout << discount(50) << '\n';
}
```

Для дешёвого товара ответа не нашлось. Это неопределённое поведение: без проверки программа вернула бы что попало. Компилятор предупреждал.

```quiz cpp-q-072
Функция `bool check(int x)` в одной ветке ничего не возвращает. Что получит тот, кто её вызвал?
- [ ] `false`
- [ ] Программа не соберётся
- [x] Неизвестно что: это UB
> Исключение одно, `main`: без `return` он сам вернёт ноль.
```

## Одно имя, разные типы

Функции могут зваться одинаково, если параметры отличаются. Это **перегрузка**: нужную выберет компилятор.

```cpp run
#include <iostream>

void show(int x) { std::cout << "число " << x << '\n'; }
void show(char x) { std::cout << "знак " << x << '\n'; }

int brew(int cups, int spoons = 2) { return cups * spoons; }

int main() {
    show(65);
    show('A');
    std::cout << brew(3) << ' ' << brew(3, 1) << '\n';
}
```

```text output
число 65
знак A
6 3
```

А `spoons = 2` это **значение по умолчанию**: его берут, если аргумент не дали.

```predict cpp-q-073
Параметр это копия
---
#include <iostream>

void addSugar(int cup) {
    cup += 5;
}

int main() {
    int cup = 1;
    addSugar(cup);
    std::cout << cup << '\n';
}
= 1
> Функция положила сахар в свою копию и выбросила её. Как достать до настоящей чашки, расскажет следующий урок.
```

```compare cpp
int cost(int cups, int price = 50) {
    return cups * price;
}
=== c
int cost(int cups, int price) {
    return cups * price;
}
> Нет ни перегрузки, ни значений по умолчанию.
=== csharp
int Cost(int cups, int price = 50) => cups * price;
> Аргумент можно назвать: `Cost(2, price: 40)`. Порядок в файле не важен.
=== java
int cost(int cups, int price) {
    return cups * price;
}
> Перегрузка есть, значений по умолчанию нет.
=== python
def cost(cups, price=50):
    return cups * price
> Без `return` вернётся `None`. Перегрузки нет.
=== javascript typescript
const cost = (cups, price = 50) => cups * price;
> Лишние и недостающие аргументы не ошибка.
=== kotlin
fun cost(cups: Int, price: Int = 50) = cups * price
> Тип стоит после имени.
=== swift
func cost(cups: Int, price: Int = 50) -> Int { cups * price }
> При вызове имена обязательны: `cost(cups: 2)`.
=== rust
fn cost(cups: i32, price: i32) -> i32 { cups * price }
> Последнее выражение без `;` и есть ответ.
=== go
func cost(cups, price int) int { return cups * price }
> Может вернуть сразу несколько значений.
=== php
function cost(int $cups, int $price = 50): int { return $cups * $price; }
> Перегрузки нет.
```

```work
Функция на один экран
На ревью часто просят: функция делает **одно** дело, и её видно целиком без прокрутки. Имя говорит, что она делает: `loadMap`, а не `process2`. Если в имени просится «и», скорее всего, это две функции.
```

## Что запомнить

- Тип ответа, имя, параметры, а `return` отдаёт результат.
- Объявление должно стоять выше вызова.
- Все пути в функции заканчиваются `return`.
