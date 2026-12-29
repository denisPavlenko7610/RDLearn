# Кривые Безье

Монетка летит в кошелёк дугой, камера облетает замок, дорога изгибается. Кривую делают из того, что уже есть: из трёх lerp.

## Архив Горизонта

Монетки у Аравинда летели в кошелёк по прямой, сквозь стены, меню и лицо главного героя. Герой моргал. Это назвали самой живой анимацией в игре.

## Lerp от lerp

Возьмём три точки: начало `A`, **опорную** `B`, конец `C`. Одна точка едет по отрезку `AB`, другая по `BC`, обе с одной долей `t`. А третья едет между ними. Её след и есть **кривая Безье**.

```plane bezier
A: -5, -2
B: -1, 4
C: 5, -1
t: 0.4
> Веди `t`: две точки едут по пунктиру, третья рисует дугу. Потом потяни `B`: кривая тянется к ней, но не доходит.
```

```csharp run
using System.Numerics;

Vector2 coin = new(0, 0);
Vector2 bend = new(2, 8);
Vector2 purse = new(8, 4);

for (float t = 0; t <= 1; t += 0.25f)
{
    Vector2 point = Bezier(coin, bend, purse, t);
    Console.WriteLine($"t {t:0.00}: {point.X:0.0} {point.Y:0.0}");
}

static Vector2 Bezier(Vector2 a, Vector2 b, Vector2 c, float t)
{
    Vector2 first = Vector2.Lerp(a, b, t);
    Vector2 second = Vector2.Lerp(b, c, t);
    return Vector2.Lerp(first, second, t);
}
```

```text output
t 0.00: 0.0 0.0
t 0.25: 1.3 3.3
t 0.50: 3.0 5.0
t 0.75: 5.3 5.3
t 1.00: 8.0 4.0
```

```quiz gm-q-201
Кривая задана точками A, B и C. Через какие из них она точно пройдёт?
- [ ] Через все три
- [x] Через A и C
- [ ] Только через B
> При `t = 0` получается A, при `t = 1` C. Точка B только притягивает.
```

```order
Собери полёт монетки в кошелёк.
1. float t = Math.Min(time / duration, 1);
2. t = t * t;
3. coin = Bezier(start, bend, purse, t);
4. if (t == 1) purse.Add(1);
> Доля времени, разгон, место на кривой, награда в конце. Плавность и форма пути настраиваются отдельно.
```

## Ровный ход

Поровну делить `t` не значит ехать с одной скоростью. На крутом повороте точки ложатся гуще, на прямой реже.

```csharp run
using System.Numerics;

Vector2 previous = Vector2.Zero;
for (int i = 1; i <= 4; i++)
{
    float t = i / 4f;
    Vector2 point = Vector2.Lerp(Vector2.Lerp(new(0, 0), new(8, 0), t), Vector2.Lerp(new(8, 0), new(8, 1), t), t);
    Console.WriteLine($"Кусок {i}: {Vector2.Distance(previous, point):0.00}");
    previous = point;
}
```

```text output
Кусок 1: 3.50
Кусок 2: 2.51
Кусок 3: 1.53
Кусок 4: 0.66
```

Для монетки это не важно, а поезд на таких рельсах то спешит, то засыпает. Тогда кривую режут на короткие отрезки, складывают их длины и идут уже по длине, а не по `t`.

```bug
Монетка должна лететь полсекунды, а долетает вдвое быстрее. Почему?
---
float duration = 0.5f;
float t = Math.Min(time / duration / duration, 1); <-
coin = Bezier(start, bend, purse, t);
> Доля это прошедшее время, делённое на всё время, и один раз. Здесь поделили дважды, поэтому доля растёт вдвое быстрее, чем нужно.
```

```compare unity
Vector3 point = Vector3.Lerp(Vector3.Lerp(a, b, t), Vector3.Lerp(b, c, t), t);
=== unreal
const FVector Point = Spline->GetLocationAtDistanceAlongSpline(Distance, ESplineCoordinateSpace::World);
> `USplineComponent` рисуют прямо на уровне. Метод идёт по длине, поэтому ход ровный.
=== godot
path_follow.progress += speed * delta
> Кривая живёт в `Path2D`, а `PathFollow2D` едет по ней с ровной скоростью.
=== roblox
local point = a:Lerp(b, t):Lerp(b:Lerp(c, t), t)
> Готовых кривых для деталей нет, пишут этой строкой.
```

```work
Четыре точки вместо трёх
В редакторах вроде Figma, Blender и в пакете Splines для Unity у кривой четыре точки: начало, конец и у каждого свой рычажок. Считают её так же, просто lerp на один этаж больше. Рычажки соседних кусков ставят на одну прямую, и стык не видно. Так из коротких кусочков складывают дороги, рельсы, траектории камеры и каждую букву, которую ты сейчас читаешь.
```

## Что запомнить

- Кривая Безье по трём точкам это три вложенных lerp.
- Она проходит через концы, а опорная точка её притягивает.
- Ровная скорость идёт по длине, а не по `t`.
