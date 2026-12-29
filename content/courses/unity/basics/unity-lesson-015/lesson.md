# Камера, которая следует за героем

Герой ушёл за край экрана, а камера осталась смотреть на пустой пол. Камеру нужно вести следом, и сделать это так, чтобы игрока не укачало.

## Архив Горизонта

Иона пересматривает записи наблюдения. «Одна камера бежала за человеком след в след. Смотреть невозможно, будто сам несёшься по лестнице. Вторая чуть отставала, и сразу спокойно».

## Самое простое

Можно вложить камеру в героя. Она поедет следом, но и повернётся вместе с ним, и каждый толчок передаст в кадр. Для вида от первого лица это подходит, для вида сзади лучше отдельный скрипт:

```csharp
using UnityEngine;

public class FollowCamera : MonoBehaviour
{
    [SerializeField] private Transform target;
    [SerializeField] private Vector3 offset = new(0f, 6f, -8f);
    [SerializeField] private float smoothTime = 0.2f;

    private Vector3 velocity;

    private void LateUpdate()
    {
        Vector3 wanted = target.position + offset;
        transform.position = Vector3.SmoothDamp(transform.position, wanted, ref velocity, smoothTime);
        transform.LookAt(target);
    }
}
```

`SmoothDamp` подводит камеру к нужной точке, как на мягкой пружине: примерно за `smoothTime` секунд. Поле `velocity` хранит её текущую скорость между кадрами, менять его самому не нужно.

## Почему LateUpdate

```order
Расставь, что происходит за один кадр.
1. Update: герой сделал шаг
2. Анимация сдвинула его тело
3. LateUpdate: камера догоняет героя
4. Кадр рисуется
> Камера ходит последней и видит героя там, где он окажется на экране.
```

В `Update` порядок двух скриптов не обещан. В одном кадре первым пойдёт герой, в другом камера, и картинка задрожит.

```quiz un-q-151
Герой двигается через `Rigidbody`, камера плавная, но герой всё равно дрожит. Что проверить?
- [x] Включён ли у Rigidbody Interpolate
- [ ] Хватает ли камере массы
- [ ] Не слишком ли маленький offset
> Физика переставляет героя 50 раз в секунду, а кадров больше. Interpolate сглаживает шаги между ними.
```

```fill un-q-152
Камера обгоняет героя на один кадр и дрожит. Куда перенести код?
---
private void [[LateUpdate|FixedUpdate|Awake]]()
{
    transform.position = target.position + offset;
}
> `LateUpdate` вызывается после всех `Update`.
```

```compare unity
private void LateUpdate()
{
    transform.position = Vector3.SmoothDamp(transform.position, wanted, ref velocity, 0.2f);
}
=== unreal
CameraBoom->bEnableCameraLag = true;
CameraBoom->CameraLagSpeed = 5.f;
> Готового Spring Arm в самом движке нет, похожее делает пакет Cinemachine.
=== godot
position = position.lerp(wanted, 1.0 - exp(-5.0 * delta))
> `SmoothDamp` сам учитывает время кадра. А для «после всех» есть отдельный метод `LateUpdate`.
=== roblox
RunService:BindToRenderStep("Follow", Enum.RenderPriority.Camera.Value, follow)
> Место в порядке задаёт не число приоритета, а сам метод `LateUpdate`.
```

```work
Камеру редко пишут с нуля
Объезд стен, тряска от взрыва, переход между двумя видами: на это уходят недели. В проектах берут пакет **Cinemachine**: ставят виртуальные камеры и настраивают их в Inspector, а скрипт только переключает нужную.

Тряску и покачивание делают отключаемыми. От них людей укачивает, и такой переключатель есть в настройках многих игр.
+ опытные приёмы работают сразу
- при странном поведении приходится разбираться в чужих настройках
```

## Попробуй в проекте

Поставь `smoothTime` 0, потом 0.2, потом 1 и побегай. Найди число, при котором приятно, и запиши. Потом перенеси код в `Update` и сравни.

## Что запомнить

- Камеру двигают в `LateUpdate`.
- `SmoothDamp` догоняет цель плавно и учитывает время.
- Дрожит физический герой: включи Interpolate.
