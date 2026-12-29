# Кватернион: поворот в 3D

Кватернион это четыре числа, в которые не надо заглядывать. Надо знать, что он хранит, и четыре действия с ним.

## Архив Горизонта

Дельта решила проверить кватернион и заглянула внутрь. Там лежало `0.7071`. Она исправила на ровное `0.71`, и антенна тихо поехала вбок и чуть-чуть растянулась. Заглядывать внутрь перестали.

## Чем плохи три угла

Три угла, **углы Эйлера**, удобны человеку: «на 30° вправо, на 10° вверх». Машине с ними плохо.

- Поворачивают по очереди, и от порядка зависит результат.
- Подними нос на 90°, и две оси совпадут: одно из направлений пропадёт. Это **gimbal lock**.
- Смешать два поворота по каждому углу отдельно выйдет криво.

## Ось и угол

Любой поворот в 3D это **одна ось и один угол**. Проткни предмет спицей и поверни. Это и хранит кватернион.

```csharp run
using System.Numerics;

Quaternion left = Quaternion.CreateFromAxisAngle(Vector3.UnitY, MathF.PI / 2);
Vector3 forward = new(0, 0, -1);

Print(Vector3.Transform(forward, left));
Print(Vector3.Transform(forward, left * left));
Print(Vector3.Transform(forward, Quaternion.Inverse(left)));

static void Print(Vector3 v) => Console.WriteLine($"{v.X:0.0;-0.0;0.0} {v.Y:0.0;-0.0;0.0} {v.Z:0.0;-0.0;0.0}");
```

```text output
-1.0 0.0 0.0
0.0 0.0 1.0
1.0 0.0 0.0
```

Ось должна быть длиной 1. Угол, как всегда, в радианах.

```pairs gm-q-241
Что делает действие с кватернионом?
Vector3.Transform(v, q) = поворачивает вектор
a * b = складывает два поворота в один
Quaternion.Inverse(q) = даёт поворот обратно
Quaternion.Slerp(a, b, t) = даёт поворот между двумя
> Четырёх действий хватает почти на всю карьеру.
```

## Порядок снова важен

Положи книгу и поверни на 90° вокруг вертикали, потом на 90° вокруг горизонтали. Повтори наоборот. Книга лежит по-разному, проверь руками.

```csharp run
using System.Numerics;

Quaternion yaw = Quaternion.CreateFromAxisAngle(Vector3.UnitY, MathF.PI / 2);
Quaternion pitch = Quaternion.CreateFromAxisAngle(Vector3.UnitX, MathF.PI / 2);
Vector3 arrow = new(0, 1, 0);

Print(Vector3.Transform(arrow, yaw * pitch));
Print(Vector3.Transform(arrow, pitch * yaw));

static void Print(Vector3 v) => Console.WriteLine($"{v.X:0.0;-0.0;0.0} {v.Y:0.0;-0.0;0.0} {v.Z:0.0;-0.0;0.0}");
```

```text output
1.0 0.0 0.0
0.0 0.0 1.0
```

В записи `a * b` первым сработает **правый**, `b`. Удобно читать так: «поворот `b` внутри поворота `a`».

```quiz gm-q-242
Голова робота повёрнута на `head` относительно тела, тело на `body`. Какой у головы поворот в мире?
- [x] `body * head`
- [ ] `head * body`
- [ ] `body + head`
> Ближний к голове поворот стоит справа: сначала голова на плечах, потом тело вместе с ней.
```

## Плавно повернуть

**Slerp** это lerp для поворотов: ведёт по короткой дуге с ровной скоростью.

```csharp run
using System.Numerics;

Quaternion from = Quaternion.Identity;
Quaternion to = Quaternion.CreateFromAxisAngle(Vector3.UnitY, MathF.PI / 2);

for (float t = 0; t <= 1; t += 0.5f)
{
    Vector3 look = Vector3.Transform(Vector3.UnitX, Quaternion.Slerp(from, to, t));
    Console.WriteLine($"t {t:0.0}: {MathF.Atan2(0 - look.Z, look.X) * 180 / MathF.PI:0} градусов");
}
```

```text output
t 0.0: 0 градусов
t 0.5: 45 градусов
t 1.0: 90 градусов
```

```bug
Антенна после поворота слегка растянулась. Какая строка виновата?
---
Quaternion turn = GetTurn();
turn.Y = 0.71f; <-
Vector3 look = Vector3.Transform(forward, turn);
> Четыре числа связаны: их общая длина равна 1. Поправил одно, и это уже не чистый поворот. Меняют кватернион только умножением и готовыми методами.
```

```compare unity
transform.rotation = Quaternion.Slerp(transform.rotation, wanted, t);
transform.rotation *= Quaternion.AngleAxis(90, Vector3.up);
=== unreal
const FQuat Next = FQuat::Slerp(Current, Wanted, T);
> В редакторе видно `FRotator`, три угла, а внутри `FTransform` лежит `FQuat`.
=== godot
quaternion = quaternion.slerp(wanted, t)
> Чаще поворачивают через `basis` или `rotate_y(angle)`, углы в радианах.
=== roblox
root.CFrame = root.CFrame:Lerp(wanted, t)
> Кватернионов в коде не видно: `CFrame:Lerp` смешивает поворот правильно сам.
```

```work
Углы для людей, кватернионы для машины
В инспекторе Unity видны три угла, хотя хранится кватернион. Один и тот же поворот можно записать углами по-разному, поэтому числа там иногда прыгают: вписал −10, а увидел 350. Из-за этого углы никогда не читают из объекта, чтобы прибавить к ним своё. Угол камеры держат в собственной переменной, а кватернион каждый кадр собирают из неё заново.
```

## Что запомнить

- Кватернион хранит поворот: ось и угол.
- `a * b`: сначала срабатывает правый поворот.
- Внутрь не заглядывай: только готовые методы и `Slerp`.
