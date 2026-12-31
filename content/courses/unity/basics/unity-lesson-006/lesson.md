# Первый скрипт: MonoBehaviour

Готовых компонентов много, но «маяк мигает, когда подходит игрок» среди них нет. Такой компонент пишут сами, и это обычный класс C#.

## Архив Горизонта

На маяке штатная деталь мигает, но не умеет подать условный сигнал, который ждёт симулятор. Кай просит не менять всю станцию из-за одного нового события.

## Свой компонент

Создай в Project скрипт: **Create → MonoBehaviour Script**, имя `BeaconSign`.

```csharp
using UnityEngine;

public class BeaconSign : MonoBehaviour
{
    [SerializeField] private string stationName = "Горизонт";
    [SerializeField] private int channel = 7;

    private void Start()
    {
        Debug.Log($"{stationName}, канал {channel}");
    }
}
```

Перетащи скрипт на `Beacon` и нажми Play. В **Console** появится строка.

- `: MonoBehaviour` превращает класс в компонент, который можно повесить на объект.
- `[SerializeField]` показывает закрытое поле в Inspector.
- `Start` Unity вызывает сама, один раз, перед первым кадром.
- `Debug.Log` пишет в Console.

```quiz un-q-061
Почему нигде не написано `new BeaconSign()`?
- [x] Компонент создаёт Unity, когда создаёт объект
- [ ] Его создаёт метод Start
- [ ] Потому что поля закрытые
> Из кода компонент добавляют через `AddComponent`, а не через `new`.
```

## Число в коде и число в Inspector

Поменяй в скрипте `channel = 7` на `9` и запусти. В консоли всё ещё 7! Значение в коде нужно только новому компоненту. У того, что уже висит на объекте, своё число сохранено в сцене, и оно важнее.

```bug
Скорость увеличили в коде, а в игре ничего не поменялось. В какой строке число, которое больше никто не читает?
---
public class Cart : MonoBehaviour
{
    [SerializeField] private float speed = 12f; <-
    private void Update() => Move(speed);
}
> Компонент запомнил старое число в сцене. Меняют его в Inspector, или через меню компонента Reset.
```

```fill un-q-062
Поле должно быть видно в Inspector, но закрыто от других классов. Что поставить?
---
[SerializeField] [[private|public|static]] float range = 5f;
> `public` тоже показал бы поле, но тогда его сможет менять любой скрипт.
```

```compare unity
[SerializeField] private int channel = 7;
void Start() => Debug.Log(channel);
=== unreal
UPROPERTY(EditAnywhere) int32 Channel = 7;
void ABeacon::BeginPlay() { UE_LOG(LogTemp, Log, TEXT("%d"), Channel); }
> `Start` это `BeginPlay`. Вызывать базовую версию не нужно: методы Unity находит по имени, а не через `override`.
=== godot
@export var channel := 7
func _ready() -> void: print(channel)
> `[SerializeField]` это `@export`, а `Start` это `_ready`. Скриптов на одном объекте может быть много.
=== roblox
local channel = beacon:GetAttribute("Channel")
print(channel)
> Скрипт привязан к объекту как компонент, а настройки видны прямо в нём, без атрибутов.
```

```work
Поля настраивает дизайнер, а не программист
Хороший компонент понятен без кода. Поля группируют заголовком, подписывают подсказкой и ограничивают ползунком. Тогда никто не поставит скорость -500 и не придёт спрашивать, что такое `spdMul`.
--- csharp
[Header("Сигнал")]
[Tooltip("Секунд между вспышками")]
[SerializeField, Range(0.1f, 5f)] private float interval = 1f;
```

## Попробуй в проекте

Повесь `BeaconSign` на три маяка и дай каждому своё имя. В консоли должно быть три разных строки, хотя скрипт один.

## Что запомнить

- Свой компонент наследуется от `MonoBehaviour`.
- `[SerializeField] private` открывает поле для Inspector.
- Число из Inspector важнее числа в коде.
