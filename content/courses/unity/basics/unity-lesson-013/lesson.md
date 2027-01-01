# Rigidbody и FixedUpdate

Герой ходит куда сказали, а ящик катится, падает и стукается сам. За такие предметы отвечает физика, и командовать ей нужно по-другому.

## Архив Горизонта

Рен загрузил в макет грузовой ящик. На развилке его толкнули, но он остановился в воздухе, будто кто-то держит невидимой рукой. «Так даже на складе не бывает».

## Кто двигает предмет

Повесь на куб компонент **Rigidbody** и запусти игру: куб упадёт. Теперь его место считает физика. Писать в `transform.position` больше нельзя: предмет телепортируется, проскочит стену или задрожит.

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

[RequireComponent(typeof(Rigidbody))]
public class CratePusher : MonoBehaviour
{
    [SerializeField] private float force = 30f;
    [SerializeField] private float kick = 5f;

    private Rigidbody crate;
    private InputAction move;
    private InputAction jump;
    private bool kickRequested;

    private void Awake()
    {
        crate = GetComponent<Rigidbody>();
        move = InputSystem.actions.FindAction("Player/Move", true);
        jump = InputSystem.actions.FindAction("Player/Jump", true);
    }

    private void Update()
    {
        if (jump.WasPressedThisFrame()) kickRequested = true;
    }

    private void FixedUpdate()
    {
        Vector2 stick = move.ReadValue<Vector2>();
        crate.AddForce(new Vector3(stick.x, 0f, stick.y) * force);

        if (!kickRequested) return;
        kickRequested = false;
        crate.AddForce(Vector3.up * kick, ForceMode.Impulse);
    }
}
```

## Два ритма

`Update` идёт в ногу с кадрами, `FixedUpdate` с физикой: по умолчанию 50 раз в секунду.

| Кадров в секунду | Что бывает |
|---|---|
| 25 | два `FixedUpdate` на один кадр |
| 50 | примерно один на один |
| 150 | один `FixedUpdate` на три кадра |

Нажатие кнопки живёт один кадр. Если проверить его в `FixedUpdate`, на 150 кадрах два нажатия из трёх пропадут. Поэтому нажатие запоминают в `Update`, а тратят в `FixedUpdate`.

```quiz un-q-131
Прыжок иногда не срабатывает, и чем мощнее компьютер, тем чаще. Где искать?
- [x] Нажатие читают в FixedUpdate
- [ ] Слишком большая масса
- [ ] Не хватает силы
> Кадров больше, чем шагов физики, и кадр с нажатием проходит мимо.
```

```order
Игрок нажал прыжок. Расставь, что происходит.
1. Update видит нажатие и ставит kickRequested
2. Проходит ещё кадр или два без физики
3. FixedUpdate видит флаг и сбрасывает его
4. AddForce толкает ящик вверх
> Без сброса флага ящик получал бы толчок на каждом шаге физики.
```

## Чем толкать

- `AddForce(f)` давит, пока вызывают: двигатель, ветер, магнит. Умножать на время не нужно.
- `AddForce(f, ForceMode.Impulse)` бьёт один раз: прыжок, взрыв, удар мяча.
- `crate.linearVelocity = v` задаёт скорость напрямую, когда нужно точное управление.

Тяжёлый ящик от той же силы разгоняется хуже: масса указана в компоненте в килограммах.

```compare unity
crate.AddForce(Vector3.up * kick, ForceMode.Impulse);
=== unreal
Crate->AddImpulse(FVector(0, 0, Kick));
> Один метод на всё, а вид толчка выбирает `ForceMode`. Высота это Y, единицы в метрах, поэтому числа меньше в сотню раз.
=== godot
crate.apply_central_impulse(Vector3.UP * kick)
> `RigidBody3D` здесь не вид узла, а компонент на обычном объекте. `_physics_process` называется `FixedUpdate`.
=== roblox
crate:ApplyImpulse(Vector3.new(0, kick, 0))
> Без компонента `Rigidbody` предмет сам не падает и на толчки не отвечает.
```

```work
Рывки часто лечит одна галочка
Физика считает 50 раз в секунду, а экран рисует 144. Предмет стоит на месте два кадра и прыгает на третьем. Поле **Interpolate** у `Rigidbody` сглаживает картинку между шагами. Его включают тому, на что смотрит камера, а не всем подряд: сглаживание тоже стоит времени.

Быстрые снаряды успевают проскочить тонкую стену между двумя шагами. Им ставят **Collision Detection → Continuous** или вовсе проверяют путь лучом.
```

## Попробуй в проекте

Поставь два одинаковых ящика рядом на ровном полу. Задай массу 1 и 10, оставь у обоих `kick = 5`. Дождись покоя, запиши начальные значения Position Y и нажми Jump один раз.

Тяжёлый ящик может подняться меньше чем на сантиметр. Если движение трудно заметить, замедли время в Project Settings → Time → Time Scale до 0.1 и повтори прыжок. Сравни пиковые значения Y с начальными. Верни прежний Time Scale.

Теперь меняй только `kick` тяжёлого ящика. Во сколько раз его нужно увеличить, чтобы высоты прыжков совпали?

## Что запомнить

- Предмет с `Rigidbody` толкают, а не переставляют.
- Ввод читают в `Update`, силу прикладывают в `FixedUpdate`.
- Постоянное давление это обычный `AddForce`, удар это `Impulse`.
