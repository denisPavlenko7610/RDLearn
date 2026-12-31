# Действия ввода

Один игрок жмёт пробел, другой держит геймпад, третий сидит с телефоном. Код не должен знать про каждого: ему хватит слова «прыжок».

## Архив Горизонта

Первые тестеры пришли с разными контроллерами. Мира замечает: в журнале действие называется «прыжок», нажали ли пробел или кнопку на геймпаде.

## Слово вместо клавиши

Имя команды называется **действием**. Клавиши к нему привязывают отдельно, в файле действий.

1. В **Project** найди файл `InputSystem_Actions` и открой его. В новом проекте он уже есть.
2. В карте **Player** посмотри действие **Move**: к нему привязаны WASD, стрелки и левый стик.
3. Добавь действие `Signal`, тип **Button**. К нему привяжи клавишу F и нижнюю кнопку геймпада.
4. Нажми **Save Asset**.

```diagram
Клавиша F <actor> | клавиатура
Кнопка геймпада <actor> | геймпад

Signal <data> | действие в карте Player

BeaconSignal <class> | твой скрипт
---
Клавиша F -> Signal
Кнопка геймпада -> Signal
Signal -> BeaconSignal: нажато
---
1. Клавиша F > Signal: Игрок нажал F. Input System находит действие.
2. Signal > BeaconSignal: Скрипт узнаёт про `Signal`, а не про клавишу.
3. Кнопка геймпада > Signal: Пришёл другой игрок с геймпадом, действие то же.
> Новую клавишу добавляют в файле, скрипт не меняется.
```

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

public class BeaconSignal : MonoBehaviour
{
    private InputAction signal;
    private InputAction move;

    private void Awake()
    {
        signal = InputSystem.actions.FindAction("Player/Signal", true);
        move = InputSystem.actions.FindAction("Player/Move", true);
    }

    private void Update()
    {
        if (signal.WasPressedThisFrame())
            Debug.Log("Сигнал подан");

        Vector2 direction = move.ReadValue<Vector2>();
        if (direction.magnitude > 0f)
            Debug.Log($"{direction.x}, {direction.y}");
    }
}
```

`true` в `FindAction` просит сразу остановиться с понятной ошибкой, если имя написано неверно. Без него в переменной окажется `null`, и ошибка появится позже и в другом месте.

```pairs
Что спросить у действия?
Прыгнуть один раз = WasPressedThisFrame
Отпустить тетиву = WasReleasedThisFrame
Держать прицел = IsPressed
Идти в сторону стика = ReadValue
> Первые два ответа верны один кадр, третий всё время, пока кнопку держат.
```

```quiz un-q-111
Прыжок проверяют через `IsPressed()`, и герой подпрыгивает снова и снова. Почему?
- [x] Кнопка нажата много кадров подряд
- [ ] Действие привязано к двум клавишам
- [ ] `Update` вызывается дважды
> Для разового действия берут `WasPressedThisFrame`: оно верно только в кадре нажатия.
```

```compare unity
if (signal.WasPressedThisFrame())
    Debug.Log("Сигнал подан");
=== unreal
EnhancedInput->BindAction(SignalAction, ETriggerEvent::Started, this, &ABeacon::Signal);
> Карта действий похожа на Mapping Context. Подписываться не обязательно: состояние действия можно спрашивать каждый кадр.
=== godot
if Input.is_action_just_pressed("signal"):
	print("Сигнал подан")
> Input Map лежит в отдельном файле и разделён на карты: игра, меню, машина. Карту целиком можно выключить.
=== roblox
ContextActionService:BindAction("Signal", onSignal, true, Enum.KeyCode.F)
> Клавиши записаны в файле действий, а не в коде, и меняет их дизайнер.
```

```work
Открыли меню — выключили карту игры
Пока игрок выбирает предмет в инвентаре, WASD не должны двигать героя. Проверку «меню открыто?» не раскидывают по всем скриптам: выключают карту `Player` и включают `UI`. Одна строка, и вся игра перестаёт слышать ввод.
--- csharp
InputSystem.actions.FindActionMap("Player").Disable();
InputSystem.actions.FindActionMap("UI").Enable();
```

## Попробуй в проекте

Поменяй у `Signal` клавишу F на пробел и проверь, что скрипт трогать не пришлось. Потом ошибись в имени: `"Player/Signl"`. Прочитай, что напишет Console с `true` и без него.

## Что запомнить

- Скрипт знает действие, клавиши знает файл действий.
- Разовое событие: `WasPressedThisFrame`, удержание: `IsPressed`.
- Направление читают через `ReadValue<Vector2>()`.
