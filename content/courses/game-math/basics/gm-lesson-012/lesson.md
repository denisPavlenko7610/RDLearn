# Прицелиться

Прошлый урок превращал угол в направление. Теперь обратно: цель вон там, на сколько повернуться?

## Архив Горизонта

Рен собрал турель, которая поливает грядки. До помидоров было двадцать градусов влево, но турель гордо поехала вправо, через триста сорок. Полила грядку, дорожку, Рена и ещё раз Рена.

## Угол до цели

**`Math.Atan2(y, x)`** берёт путь до цели и возвращает угол, под которым он идёт. Обрати внимание: сначала `y`, потом `x`.

```plane aim
башня: -1, -1
цель: 3, 2
> Обведи цель вокруг башни. Справа 0°, сверху 90°, слева 180°, снизу −90°.
```

```csharp run
Console.WriteLine(GetAngle(4, 3));
Console.WriteLine(GetAngle(0, 5));
Console.WriteLine(GetAngle(-2, 0));
Console.WriteLine(GetAngle(1, -1));

static double GetAngle(double dx, double dy) => Math.Round(Math.Atan2(dy, dx) * 180 / Math.PI, 1);
```

```text output
36.9
90
180
-45
```

Есть и обычный `Math.Atan(dy / dx)`, но он путает «вправо-вверх» с «влево-вниз»: отношение у них одинаковое. И ещё он делит на ноль, когда цель ровно сверху. Двойка в имени `Atan2` значит «два числа», и обеих бед с ним нет.

```quiz gm-q-121
Башня в (2; 2), цель в (2; 7). Что вернёт `Math.Atan2(5, 0)` в градусах?
- [ ] 0°
- [x] 90°
- [ ] Ошибку: деление на ноль
> Цель ровно сверху. `Atan2` сам разбирается с нулевым `x`.
```

## Короткий путь

Башня смотрит на 170°, цель под −170°. Вычитание даёт −340°, хотя повернуть надо на 20°. Углы ходят по кругу, и разницу возвращают в границы от −180° до 180°.

```csharp run
Console.WriteLine(GetTurn(170, -170));
Console.WriteLine(GetTurn(10, 350));
Console.WriteLine(GetTurn(0, 90));

static double GetTurn(double from, double to)
{
    double turn = (to - from) % 360;
    if (turn > 180)
        turn -= 360;
    if (turn < -180)
        turn += 360;
    return turn;
}
```

```text output
20
-20
90
```

Знак ответа это сторона: плюс против часовой стрелки, минус по часовой.

```order
Собери поворот башни за один кадр.
1. Vector2 way = target - tower;
2. double wanted = Math.Atan2(way.Y, way.X) * 180 / Math.PI;
3. double turn = GetTurn(angle, wanted);
4. angle += Math.Clamp(turn, -speed * deltaTime, speed * deltaTime);
> `Clamp` ограничивает поворот скоростью, а когда остаток мал, поворачивает ровно на остаток. Дрожи нет.
```

```compare unity
float wanted = Mathf.Atan2(way.y, way.x) * Mathf.Rad2Deg;
angle = Mathf.MoveTowardsAngle(angle, wanted, speed * Time.deltaTime);
=== unreal
const FRotator Wanted = UKismetMathLibrary::FindLookAtRotation(Tower, Target);
Rotation = FMath::RInterpConstantTo(Rotation, Wanted, DeltaTime, Speed);
> Короткий путь выбирается сам.
=== godot
rotation = rotate_toward(rotation, (target - position).angle(), speed * delta)
> Есть и `look_at(target)`: повернуться сразу, без скорости.
=== roblox
root.CFrame = CFrame.lookAt(root.Position, target)
> Поворот здесь часть `CFrame`, отдельного угла нет. Плавно поворачивают через `CFrame:Lerp`.
```

```work
Картинка смотрит вверх
Код верный, а корабль летит боком. Почти всегда виновата картинка: художник нарисовал его носом вверх, а угол 0° смотрит вправо. Поэтому к углу прибавляют или отнимают 90°. Поправку пишут один раз, рядом с картинкой и с понятным именем: `spriteAngleOffset`. Иначе через полгода в пяти файлах будет пять загадочных `- 90`.
```

## Что запомнить

- Угол до цели даёт `Math.Atan2(y, x)`, сначала `y`.
- Разницу углов возвращают в границы от −180° до 180°.
- Поворот за кадр ограничивают скоростью через `Clamp`.
