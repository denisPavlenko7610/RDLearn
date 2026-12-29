# Третье число: векторы в 3D и нормаль

В 3D почти всё остаётся прежним: сложение, длина, нормализация, `Dot`. Просто чисел теперь три. Новое только одно: `Cross` даёт не число, а целый вектор.

## Архив Горизонта

Вера посадила челнок на склон так, как привыкла: ровно. Склон был другого мнения. Челнок съехал к подножию с большим достоинством и двумя кружками чая.

## То же самое, но на одно число больше

```csharp run
using System.Numerics;

Vector3 shuttle = new(1, 5, 2);
Vector3 pad = new(3, 2, 8);

Vector3 way = pad - shuttle;
Console.WriteLine(way);
Console.WriteLine($"Расстояние: {way.Length()}");
Console.WriteLine($"Dot: {Vector3.Dot(way, new Vector3(0, -1, 0))}");
```

```text output
<2, -3, 6>
Расстояние: 7
Dot: 3
```

Пифагор тоже вырос на одно слагаемое: `√(x² + y² + z²)`. Проверь: `2² + 3² + 6² = 49`, корень 7.

Какая ось смотрит вверх, решает движок. В Unity и Godot это `y`, в Unreal `z`. Здесь вверх смотрит `y`.

```quiz gm-q-221
Герой ходит по земле, вверх смотрит `y`. Как посчитать расстояние до врага, не замечая разницы в высоте?
- [ ] Взять `x` и `y`
- [x] Обнулить `y` у пути и взять длину
- [ ] Поделить длину на 3
> По земле ходят вдоль `x` и `z`. Враг на крыше прямо над героем окажется на расстоянии 0.
```

## Cross в 3D

Возьми два вектора, которые лежат на поверхности. **`Vector3.Cross`** даст третий, который торчит из неё под прямым углом. Это и есть **нормаль**.

```csharp run
using System.Numerics;

Vector3 forward = new(0, 0, 1);
Vector3 right = new(1, 0, 0);
Console.WriteLine($"Ровный пол: {Vector3.Cross(forward, right)}");

Vector3 uphill = new(0, 1, 1);
Vector3 normal = Vector3.Normalize(Vector3.Cross(uphill, right));
Console.WriteLine($"Склон: {normal.X:0.00} {normal.Y:0.00} {normal.Z:0.00}");
```

```text output
Ровный пол: <0, 1, 0>
Склон: 0.00 0.71 -0.71
```

Порядок важен: поменяй аргументы местами, и нормаль уйдёт под пол.

## Насколько крутой склон

Нормаль ровного пола смотрит прямо вверх. Чем круче склон, тем сильнее она отклонилась. Угол между двумя векторами мы уже умеем: `Dot` это косинус.

```csharp run
using System.Numerics;

Vector3 normal = Vector3.Normalize(new(0, 1, -1));
float cos = Vector3.Dot(normal, Vector3.UnitY);
Console.WriteLine($"Уклон: {MathF.Acos(cos) * 180 / MathF.PI:0} градусов");
```

```text output
Уклон: 45 градусов
```

```bug
Герой не может зайти даже на пологую горку. Где ошибка?
---
float maxSlope = 45;
float cos = Vector3.Dot(normal, Vector3.UnitY);
bool canWalk = cos <= MathF.Cos(maxSlope * MathF.PI / 180); <-
> На ровном полу косинус 1, и чем круче, тем он меньше. Можно идти, когда косинус **не меньше** порога: `>=`.
```

```compare unity
float slope = Vector3.Angle(hit.normal, Vector3.up);
=== unreal
const bool bWalkable = Hit.ImpactNormal.Z >= FMath::Cos(FMath::DegreesToRadians(MaxSlope));
> Вверх смотрит Z, поэтому `Dot` с верхом это просто `Normal.Z`.
=== godot
var slope := rad_to_deg(get_floor_normal().angle_to(Vector3.UP))
> Предел уже есть в настройках персонажа: `floor_max_angle`.
=== roblox
local slope = math.deg(math.acos(hit.Normal:Dot(Vector3.yAxis)))
> У персонажа это `MaxSlopeAngle`, по умолчанию 89 градусов.
```

```work
Свет это тоже Dot
Почему сторона куба, повёрнутая к лампе, светлее? Видеокарта берёт нормаль точки, направление на лампу и считает их `Dot`. Единица это полный свет, ноль и меньше это тень. Эта строка выполняется для миллионов точек в каждом кадре, и называется она освещением по Ламберту. То же самое умножение, которым страж решает, видит ли он тебя.
```

## Что запомнить

- В 3D формулы те же, чисел на одно больше.
- `Vector3.Cross` двух векторов поверхности даёт её нормаль.
- Крутизну склона говорит `Dot` нормали с направлением вверх.
