# Движение с препятствием

Пока маркер меняет `position`, стен для него нет: координату можно записать любую. Чтобы упереться в стену, движение отдают физике.

## Архив Горизонта

Сэм останавливает тележку у перегородки. «Когда проход занят, можно ехать вдоль стены. Поперёк стены пути нет».

## Что нужно в сцене

```diagram
Marker <class> | герой | CharacterBody2D
  velocity
  move_and_slide()
Wall <class> | стена | StaticBody2D

Форма героя <class> | прямоугольник 64 × 24 | CollisionShape2D
Форма стены <class> | прямоугольник 24 × 240 | CollisionShape2D
---
Marker -> Форма героя
Wall -> Форма стены
Marker -> Wall: упирается
---
1. Marker > Форма героя: Столкновения считаются по форме, а не по картинке или надписи.
2. Wall > Форма стены: Стена никуда не едет, поэтому она `StaticBody2D`.
3. Marker > Wall: `move_and_slide` двигает героя и останавливает его там, где формы встретились.
> Без формы тело есть, но сквозь него проходят.
```

1. У `Marker` выбери **Motion Mode → Floating**: это вид сверху, без пола. Добавь `CollisionShape2D` с новой `RectangleShape2D` размером 64 × 24 и поставь её в (32, 12), под надпись.
2. К корню добавь `StaticBody2D` с именем `Wall` в точке (360, 180). Внутрь положи `CollisionShape2D` 24 × 240 и `ColorRect` того же размера в точке (-12, -120), чтобы стену было видно.

## Скорость вместо координаты

```gdscript
extends CharacterBody2D

const SPEED := 120.0


func _physics_process(_delta: float) -> void:
	velocity = SPEED * Input.get_vector(
		"station_left", "station_right", "station_up", "station_down"
	)
	move_and_slide()
```

- `velocity` — желаемая скорость в пикселях в секунду.
- `move_and_slide()` двигает тело, останавливает у препятствия и ведёт вдоль него.
- `_physics_process` вызывается ровно 60 раз в секунду, не завися от частоты кадров.

На `delta` здесь не умножают: `move_and_slide` делает это сам.

```quiz gd-q-015
Где вызывают move_and_slide?
- [x] В _physics_process
- [ ] В _ready один раз
- [ ] В обработчике сигнала pressed
> Метод рассчитан на физический шаг.
```

```bug
Герой проходит сквозь стену, хотя формы на месте. Какая строка виновата?
---
func _physics_process(delta: float) -> void:
	velocity = direction * SPEED
	position += velocity * delta <-
	move_and_slide()
> Прямая запись в `position` переносит тело без проверки столкновений. Двигает только `move_and_slide`.
```

```pairs
Какое тело для чего?
Игрок и враги = CharacterBody2D
Стены и пол = StaticBody2D
Бочка, которую можно толкнуть = RigidBody2D
Зона, которая замечает вход = Area2D
> Управляемым движет код, а бочкой — сама физика.
```

## Попробуй в проекте

Из точки (120, 90) зажми D: маркер остановится у стены. Не отпуская D, зажми S: он поедет вниз вдоль неё. Чтобы увидеть формы, включи **Debug → Visible Collision Shapes** и запусти сцену снова.

```compare godot
velocity = direction * SPEED
move_and_slide()
=== unity
controller.Move(direction * (speed * Time.fixedDeltaTime));
> На время умножать не нужно: `move_and_slide()` сам берёт `velocity` и длину шага.
=== unreal
AddMovementInput(Direction);
> Готового CharacterMovement с ходьбой и прыжком нет: скорость каждый шаг задаёшь сам.
=== roblox
humanoid:Move(direction)
> Готового персонажа с `Humanoid` нет, поэтому скорость и остановку пишут в своём скрипте.
```

```work
Кто с кем сталкивается, решают слои
Пули героя не должны задевать героя, а монеты мешать врагам. У каждого тела есть **Layer** — кто я, и **Mask** — кого замечаю. Слоям сразу дают имена в **Project Settings → Layer Names**: «игрок», «враг», «стена». Без имён через неделю никто не помнит, что такое слой 3.
```

## Что запомнить

- Столкновения считают по `CollisionShape2D`.
- Задают `velocity`, двигает `move_and_slide()`.
- Физика живёт в `_physics_process`, на `delta` скорость не умножают.
