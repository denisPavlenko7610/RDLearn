# Направление и скорость

Зажми «вверх» и «вправо», и герой побежит в полтора раза быстрее. Это не баг клавиатуры, это длина вектора.

## Архив Горизонта

Аравинд заметил, что игроки ходят по его уровню только наискосок. Он искал в этом глубокий смысл и даже написал статью. Потом измерил скорость.

## Длина прячется в диагонали

Ввод «вправо» это `(1; 0)`, длина 1. «Вправо и вверх» это `(1; 1)`, а длина у него `√2`, примерно `1.41`. На столько герой и ускоряется.

**Нормализация** делит вектор на его длину. Направление остаётся, длина становится 1.

```plane normalize
v: 3, 3
> Короткая стрелка это направление. Тяни `v` куда угодно: длина направления всегда 1. Поставь `v` в центр и увидишь особый случай.
```

```csharp run
using System.Numerics;

Vector2 input = new(1, 1);
Console.WriteLine($"Длина ввода: {input.Length():0.00}");

Vector2 direction = Vector2.Normalize(input);
Console.WriteLine($"Направление: {direction.X:0.00} {direction.Y:0.00}");
Console.WriteLine($"Длина направления: {direction.Length():0.00}");

Vector2 nothing = Vector2.Normalize(Vector2.Zero);
Console.WriteLine($"Нулевой ввод: {nothing.X}");
```

```text output
Длина ввода: 1.41
Направление: 0.71 0.71
Длина направления: 1.00
Нулевой ввод: NaN
```

У нулевого вектора направления нет: ноль делится на ноль, и выходит `NaN`. Герой с координатой `NaN` пропадает с карты навсегда. Поэтому длину сначала проверяют.

```bug
Герой исчезает, как только отпускаешь клавиши. Какая строка виновата?
---
Vector2 input = ReadInput();
Vector2 direction = Vector2.Normalize(input); <-
position += direction * speed;
> Без нажатых клавиш `input` нулевой, и вместо направления получается `NaN`. Сначала проверка: `if (input != Vector2.Zero)`.
```

## Скорость это путь за секунду

Игра рисует 30, 60 или 144 кадра в секунду. Если прибавлять по 5 за кадр, на быстром компьютере герой станет в пять раз быстрее. Поэтому скорость задают **в секунду** и умножают на длительность кадра, `deltaTime`.

```csharp run
Console.WriteLine(Run(framesPerSecond: 30));
Console.WriteLine(Run(framesPerSecond: 144));

static string Run(int framesPerSecond)
{
    float speed = 5;
    float deltaTime = 1f / framesPerSecond;
    float position = 0;

    for (int frame = 0; frame < framesPerSecond; frame++)
        position += speed * deltaTime;

    return $"{framesPerSecond} кадров, за секунду пройдено {position:0.00}";
}
```

```text output
30 кадров, за секунду пройдено 5.00
144 кадров, за секунду пройдено 5.00
```

```order
Собери движение героя за один кадр.
1. Vector2 input = ReadInput();
2. if (input == Vector2.Zero) return;
3. Vector2 direction = Vector2.Normalize(input);
4. position += direction * speed * deltaTime;
> Прочитать, проверить на ноль, взять направление, сдвинуть. Этот порядок одинаков в любом движке.
```

```quiz gm-q-081
Скорость 6 метров в секунду, кадр длится 0.02 секунды. Сколько герой пройдёт за кадр?
- [ ] 6 метров
- [ ] 3 метра
- [x] 0.12 метра
> `6 * 0.02 = 0.12`. За 50 таких кадров, то есть за секунду, наберётся ровно 6.
```

```compare unity
Vector2 direction = move.ReadValue<Vector2>().normalized;
transform.position += (Vector3)(direction * speed * Time.deltaTime);
=== unreal
AddMovementInput(Direction, 1.f);
> Персонаж сам ограничивает длину ввода и умножает на время. Скорость лежит в `MaxWalkSpeed`.
=== godot
velocity = Input.get_vector("left", "right", "up", "down") * speed
move_and_slide()
> `get_vector` уже ограничил длину единицей, а `move_and_slide` сам умножает на время кадра.
=== roblox
humanoid:Move(direction)
> Скорость задаёт `WalkSpeed`. Свой счётчик времени даёт `RunService.Heartbeat`.
```

```work
Стик нажат наполовину
Геймпад умеет «чуть-чуть»: стик отклонён наполовину, герой крадётся. Нормализация сделает из этого бег. Поэтому длину не приравнивают к единице, а только не дают ей превысить единицу: в Unity это `Vector2.ClampMagnitude(input, 1)`. Клавиатурная диагональ обрезается, а лёгкое нажатие остаётся лёгким.
```

## Что запомнить

- Нормализация оставляет направление, длину делает единицей.
- У нулевого вектора направления нет, проверяй его первым.
- Скорость задают в секунду и умножают на `deltaTime`.
