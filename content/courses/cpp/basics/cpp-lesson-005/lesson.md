# Условия и switch

Программа без условий как дверь без замка: пускает всех. Научим её смотреть, кто пришёл.

## Архив Горизонта

Марк поставил умный замок. Замок спросил пароль. Рен сказал: «Я Рен». Замок открылся: в коде стояло `=` вместо `==`. С тех пор замок уверен, что все на свете Рены.

## if и else

```cpp run
#include <iostream>

int main() {
    int badge = 7;
    bool isNight = true;

    if (badge == 0) {
        std::cout << "нет пропуска\n";
    } else if (isNight && badge < 10) {
        std::cout << "ночью нельзя\n";
    } else {
        std::cout << "проходи\n";
    }
}
```

```text output
ночью нельзя
```

- `==` сравнивает, `=` записывает. Одна чёрточка, а разница огромная.
- `&&` значит «и», `||` «или», `!` «не».
- Проверка идёт слева направо и останавливается, как только ответ ясен.

А вот тот самый замок. Компилятор предупреждает, но собирает.

```cpp run
#include <iostream>

int main() {
    int guest = 3;
    if (guest = 1) {
        std::cout << "Здравствуй, Рен номер " << guest << '\n';
    }
}
```

```text output
Здравствуй, Рен номер 1
```

```quiz cpp-q-051
Почему дверь открылась?
- [ ] `3` похоже на `1`
- [x] В `guest` записали `1`, а любое число кроме нуля это «правда»
- [ ] `if` не работает с числами
> Предупреждения читают. В проектах их делают ошибками, и такой код просто не соберётся.
```

## Короткий выбор

```cpp run
#include <iostream>
#include <string>

int main() {
    int crew = 1;
    std::string word = crew == 1 ? "человек" : "людей";
    std::cout << crew << ' ' << word << '\n';

    if (int free = 5 - crew; free > 0) {
        std::cout << "мест ещё " << free << '\n';
    }
}
```

```text output
1 человек
мест ещё 4
```

`условие ? да : нет` выбирает одно из двух значений. А в `if` можно завести переменную, которая живёт только внутри него.

## switch

Много значений одной переменной удобнее разводить через `switch`. Для набора вариантов заводят **`enum class`**: список имён вместо загадочных чисел.

```cpp run
#include <iostream>

enum class Door { closed, open, stuck };

int main() {
    Door door = Door::stuck;

    switch (door) {
    case Door::closed:
        std::cout << "закрыта\n";
        break;
    case Door::open:
        std::cout << "открыта\n";
        break;
    case Door::stuck:
        std::cout << "заело, зову Рена\n";
        break;
    }
}
```

```text output
заело, зову Рена
```

Без `break` программа **провалится** в следующий случай и выполнит его тоже.

```predict cpp-q-052
Здесь забыли `break`
---
#include <iostream>

int main() {
    int level = 1;
    switch (level) {
    case 1:
        std::cout << "чай\n";
    case 2:
        std::cout << "кофе\n";
        break;
    case 3:
        std::cout << "какао\n";
    }
}
= чай
= кофе
> Из первого случая программа провалилась во второй и вышла только на `break`. Если так задумано, пишут `[[fallthrough]];`.
```

```fill cpp-q-053
Выйти, когда пропуска нет или он просрочен
---
if (badge == 0 || [[isExpired|!isExpired]]) {
    std::cout << "стой\n";
}
> `||` хватает одного из двух. С `!` стоп получили бы те, у кого пропуск в порядке.
```

```compare cpp
switch (door) {
case Door::open: enter(); break;
default: wait();
}
=== c
switch (door) {
case DOOR_OPEN: enter(); break;
default: wait();
}
> То же самое. Имена `enum` видны всем сразу, без `Door::`.
=== csharp
var next = door switch {
    Door.Open => "входи",
    _ => "жди",
};
> Возвращает значение. Обычный `switch` тоже есть, и провалиться он не даст.
=== java
var next = switch (door) {
    case OPEN -> "входи";
    default -> "жди";
};
> Со стрелкой провала нет.
=== kotlin
when (door) {
    Door.OPEN -> enter()
    else -> wait()
}
> Провала нет.
=== swift
switch door {
case .open: enter()
default: wait()
}
> Провала нет, но разобрать надо все случаи.
=== rust
match door {
    Door::Open => enter(),
    _ => wait(),
}
> Забытый случай не соберётся.
=== go
switch door {
case Open: enter()
default: wait()
}
> `break` подразумевается.
=== python
match door:
    case Door.OPEN: enter()
    case _: wait()
> Появился в Python 3.10.
=== javascript typescript
switch (door) {
    case 'open': enter(); break;
    default: wait();
}
> Проваливается так же, как C++.
=== php
match ($door) {
    Door::Open => enter(),
    default => wait(),
};
> `match` не проваливается. Старый `switch` тоже есть.
```

```work
Без default
Если `switch` разбирает `enum class`, `default` часто не пишут нарочно. Тогда компилятор сам скажет, какой случай забыт. Добавили новую дверь `Door::sliding`, и он показал все места, где про неё не подумали.
```

## Что запомнить

- `==` сравнивает, `=` записывает. Читай предупреждения.
- `switch` проваливается: в конце случая нужен `break`.
- `enum class` даёт вариантам имена.
