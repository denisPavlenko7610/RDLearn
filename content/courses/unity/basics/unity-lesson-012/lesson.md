# Движение персонажа

Стик отдал два числа, а мир трёхмерный. Осталось превратить их в шаг по полу, повернуть героя и не дать ему ускориться по диагонали.

## Архив Горизонта

В журнале прогона поворот есть, а на экране погрузчик упорно смотрит прямо. Кай не принимает маршрут, пока тот не научится ехать туда, куда направлен.

## Из стика в пол

У стика есть «вправо» и «вверх». На полу «вверх» означает вперёд, а это ось **Z**. Ось Y остаётся для высоты.

```diagram
Стик <actor> | два числа | Vector2
  x = вправо
  y = вперёд

Шаг <data> | по полу | Vector3
  x = стик.x
  y = 0
  z = стик.y
---
Стик -> Шаг
---
1. Стик: Наклонили вперёд и чуть вправо: (0.3, 0.9).
2. Стик > Шаг: X переходит в X, а Y стика становится Z мира.
3. Шаг: Высота равна нулю, поэтому герой идёт по полу, а не в небо.
> Самая частая ошибка здесь: записать `stick.y` в `y`, и герой взлетает.
```

Добавь на героя (подойдёт **3D Object → Capsule**) компонент **Character Controller** и скрипт. Капсуле удали `Capsule Collider`: контроллер сам себе коллайдер.

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

[RequireComponent(typeof(CharacterController))]
public class HeroMovement : MonoBehaviour
{
    [SerializeField] private float speed = 4f;
    [SerializeField] private float turnSpeed = 720f;

    private CharacterController body;
    private InputAction move;

    private void Awake()
    {
        body = GetComponent<CharacterController>();
        move = InputSystem.actions.FindAction("Player/Move", true);
    }

    private void Update()
    {
        Vector2 stick = move.ReadValue<Vector2>();
        Vector3 direction = Vector3.ClampMagnitude(new Vector3(stick.x, 0f, stick.y), 1f);
        body.Move(direction * (speed * Time.deltaTime));

        if (direction.sqrMagnitude < 0.01f) return;
        Quaternion look = Quaternion.LookRotation(direction);
        transform.rotation = Quaternion.RotateTowards(transform.rotation, look, turnSpeed * Time.deltaTime);
    }
}
```

- `ClampMagnitude(..., 1f)` не даёт диагонали стать длиннее единицы, а лёгкий наклон стика оставляет лёгким.
- `body.Move` двигает и останавливает у стены. Запись в `transform.position` прошла бы насквозь.
- `LookRotation` превращает направление в поворот, `RotateTowards` поворачивает не рывком, а с заданной скоростью.

```quiz un-q-121
Зачем выходить через `return`, когда стик почти не наклонён?
- [x] Нельзя повернуться в сторону нуля
- [ ] Чтобы сэкономить память
- [ ] Чтобы герой быстрее остановился
> У нулевого вектора нет направления. Без проверки герой каждый раз отворачивался бы к одной стене, а Console ругалась.
```

```bug
При лёгком наклоне стика герой всё равно бежит в полную силу. Какая строка виновата?
---
Vector2 stick = move.ReadValue<Vector2>();
Vector3 direction = new Vector3(stick.x, 0f, stick.y).normalized; <-
body.Move(direction * (speed * Time.deltaTime));
> `normalized` растягивает и 0,2 до единицы. `ClampMagnitude` только ограничивает сверху.
```

```compare unity
body.Move(direction * (speed * Time.deltaTime));
=== unreal
AddMovementInput(Direction);
> Готового CharacterMovement с ходьбой, прыжком и гравитацией нет: `CharacterController` только двигает и упирается.
=== godot
velocity = direction * speed
move_and_slide()
> На время кадра умножают сами. Гравитацию тоже: `Move` о ней не знает.
=== roblox
humanoid:Move(direction)
> `Humanoid` нет, поэтому скорость, поворот и падение пишут в своём скрипте.
```

```work
Скорость настраивают в игре, а не в коде
«Чуть быстрее, но чтобы не скользил» говорят десятки раз за день. Поэтому числа держат в Inspector или в отдельном файле настроек `ScriptableObject`: такие правки сохраняются и после остановки игры. Дизайнер крутит их сам и не ждёт сборку.
--- csharp
[CreateAssetMenu(menuName = "Настройки/Движение")]
public class MovementSettings : ScriptableObject
{
    public float speed = 4f;
}
```

## Попробуй в проекте

Добавь гравитацию: заведи поле `fall`, каждый кадр прибавляй к нему `-9.81f * Time.deltaTime`, а в `Move` передавай и его по оси Y. Когда `body.isGrounded`, возвращай `fall` к -1. Применяй скорость падения до проверки длины направления, иначе в покое герой зависнет. Убедись, что скорость по Y не умножается на `speed`. Сойди с ящика и отпусти управление в воздухе. Герой должен долететь до пола и остановиться. Измени `speed` и проверь, что время падения с той же высоты осталось прежним.

## Что запомнить

- Y стика становится Z мира.
- Диагональ ограничивает `ClampMagnitude`.
- `CharacterController.Move` замечает стены, `transform.position` нет.
