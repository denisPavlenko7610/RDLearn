# Игровой цикл

Любая игра это бесконечный цикл: прочитать кнопки, подвинуть мир, нарисовать. Шестьдесят раз в секунду. Вся хитрость в том, **на сколько** подвинуть.

## Архив Горизонта

Рен написал игру, где робот идёт на шаг за кадр. На старом компьютере робот гулял. На новом робот ушёл за карту, вышел в город и устроился на работу. Мы скучаем.

## Время вместо кадров

```cpp run
#include <iostream>

struct Robot {
    double x = 0;
    double speed = 60;
    void update(double seconds) { x += speed * seconds; }
};

int main() {
    Robot slow, quick;
    for (int frame = 0; frame < 30; ++frame) slow.update(1.0 / 30);
    for (int frame = 0; frame < 120; ++frame) quick.update(1.0 / 120);
    std::cout << slow.x << ' ' << quick.x << '\n';
}
```

```text output
60 60
```

**Дельта** это сколько секунд прошло с прошлого кадра. Скорость умножают на неё, и за секунду оба прошли одинаково.

## Почему дельты мало

Прыжок, пружина и столкновение считаются по-разному при разном шаге: большой шаг пролетит сквозь стену. Поэтому физику двигают **постоянным шагом**, а лишнее время копят.

```cpp run
#include <iostream>

int main() {
    constexpr double step = 0.02;
    double saved = 0;
    int tick = 0;
    for (double frame : {0.016, 0.017, 0.050, 0.016}) {
        saved += frame;
        int done = 0;
        while (saved >= step) {
            saved -= step;
            ++tick;
            ++done;
        }
        std::cout << "кадр " << frame << ": шагов " << done << '\n';
    }
    std::cout << "всего " << tick << '\n';
}
```

```text output
кадр 0.016: шагов 0
кадр 0.017: шагов 1
кадр 0.05: шагов 3
кадр 0.016: шагов 0
всего 4
```

```order ca-q-211
Что делает кадр с постоянным шагом
1. Узнать, сколько прошло, и добавить в копилку
2. Пока в копилке хватает на шаг, двигать мир на один шаг
3. Посчитать остаток в копилке
4. Нарисовать между прошлым и новым местом
> Остаток никуда не пропадает: он достанется следующему кадру.
```

```bug ca-q-212
После загрузки уровня игра замирает и уже не отмирает. Какая строка виновата?
---
double frame = clock.restart();
saved += frame; <-
while (saved >= step) {
    updateWorld(step);
    saved -= step;
}
> Загрузка длилась пять секунд, и цикл должен наверстать 250 шагов. Пока он считает, копится ещё. Это «спираль смерти», и время кадра ограничивают: `std::min(frame, 0.25)`.
```

## Плавная картинка

Мир двигается 50 раз в секунду, а рисуют 144. Чтобы не дёргалось, рисуют **между** двумя последними состояниями.

```cpp run
#include <cmath>
#include <iostream>

int main() {
    double previous = 10;
    double current = 12;
    constexpr double step = 0.02;
    for (double saved : {0.0, 0.005, 0.015})
        std::cout << std::lerp(previous, current, saved / step) << ' ';
    std::cout << '\n';
}
```

```text output
10 10.5 11.5 
```

```quiz ca-q-213
Экран показывает 144 кадра, физика делает 50 шагов. Где двигать камеру за героем?
- [ ] В шаге физики, вместе с героем
- [x] В кадре, по сглаженному месту героя
- [ ] Всё равно
> Камера в шаге физики дёргалась бы 50 раз в секунду на экране, который рисует 144. Глаз это замечает первым.
```

```compare cpp
while (saved >= step) { update(step); saved -= step; }
=== c
while (saved >= step) { update(step); saved -= step; }
> Слово в слово.
=== csharp
void FixedUpdate() { } void Update() { }
> В Unity копилка внутри: `FixedUpdate` и `Update`.
=== java kotlin
Gdx.graphics.getDeltaTime()
> libGDX даёт дельту, шаг пишут сами.
=== swift
override func update(_ currentTime: TimeInterval) { }
> SpriteKit даёт время, а не дельту.
=== rust
app.add_systems(FixedUpdate, move_robots);
> Bevy.
=== go
func (g *Game) Update() error { return nil }
> Ebitengine сам зовёт 60 раз в секунду.
=== python
seconds = clock.tick(60) / 1000
> pygame.
=== javascript typescript
requestAnimationFrame(function frame(now) { });
> Браузер зовёт перед каждым кадром экрана.
=== php
// игровой цикл здесь не пишут
> Сервер отвечает на запросы.
```

```work
Бюджет кадра
На 60 кадров есть 16,6 миллисекунды, на 120 всего 8,3. Всё, что не влезает, режут на части: пути искать не всем роботам сразу, а десяти за кадр. Unity и Unreal держат оба ритма: `FixedUpdate` и обычный `Update`, `Tick` и подшаги физики.
```

## Что запомнить

- Скорость умножают на дельту.
- Физика идёт постоянным шагом, лишнее в копилку.
- Время кадра ограничивают сверху.
