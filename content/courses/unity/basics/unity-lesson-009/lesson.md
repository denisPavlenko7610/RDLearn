# Ссылки: Inspector и GetComponent

Кнопка открывает дверь. Значит, у неё должен быть адрес этой двери: в Unity такой адрес называют **ссылкой**, и получить его можно двумя способами.

## Архив Горизонта

Иона связала сигнал прибытия не с той дверью: в тесном депо таблички похожи. Теперь каждое событие должно попадать к нужному адресу; иначе учебный прогон открывает пустой коридор.

## Два способа

Сначала создай компонент `Door.cs` из задания в конце урока. Кнопке нужен его публичный метод `void Open()`. Для проверки в режиме Play выбери «Нажать» в меню компонента DoorButton.

**Чужой объект** перетаскивают в поле. **Соседний компонент** на этом же объекте находят сами:

```csharp
using UnityEngine;

[RequireComponent(typeof(AudioSource))]
public class DoorButton : MonoBehaviour
{
    [SerializeField] private Door door;
    private AudioSource click;

    private void Awake()
    {
        click = GetComponent<AudioSource>();
    }

    [ContextMenu("Нажать")]
    public void Press()
    {
        click.Play();
        door.Open();
    }
}
```

`[RequireComponent]` добавит `AudioSource` вместе со скриптом и не даст его удалить. Так `GetComponent` точно что-нибудь найдёт.

```diagram
DoorButton <class> | кнопка на стене
  door
  click
AudioSource <class> | щелчок | тот же объект

Door <class> | дверь в коридоре | другой объект
  Open()
---
DoorButton -> AudioSource: GetComponent
DoorButton -> Door: ссылка из Inspector
---
1. DoorButton > AudioSource: Сосед по объекту. Находим один раз, в `Awake`.
2. DoorButton > Door: Дверь в другом месте сцены. Её перетащили в поле.
> Сосед ищется сам, чужого назначают руками.
```

```pairs
Как получить ссылку?
Компонент на том же объекте = GetComponent в Awake
Дверь в другом конце уровня = поле в Inspector
Компонент на ребёнке = GetComponentInChildren
Враг, в которого попал луч = hit.collider.GetComponent
> То, что появилось уже во время игры, в Inspector не назначить. Его приносит само событие.
```

## Когда поле осталось пустым

```text
UnassignedReferenceException: The variable door of DoorButton has not been assigned.
```

Unity называет и поле, и скрипт. Щёлкни по строке в Console, и в Hierarchy подсветится объект, у которого поле пустое.

```quiz un-q-091
Есть двадцать кнопок, у одной поле пустое. Когда об этом узнаешь?
- [x] Когда нажмут именно эту кнопку
- [ ] При запуске игры
- [ ] При сохранении сцены
> Ошибка возникает там, где ссылкой пользуются. Поэтому важные поля проверяют заранее, в `Awake` или в тесте сцены.
```

```compare unity
click = GetComponent<AudioSource>();
=== unreal
Click = FindComponentByClass<UAudioComponent>();
> Поле с `[SerializeField]` заменяет `UPROPERTY(EditInstanceOnly)`: ссылку на другой объект сцены назначают там же, в свойствах.
=== godot
@onready var click: AudioStreamPlayer = $Click
> Искать по пути не принято: переименованный объект сломает строку. Соседа находят по типу, чужого перетаскивают в поле.
=== roblox
local click = button:FindFirstChildOfClass("Sound")
> Похоже на поиск по классу, но ищут среди компонентов самого объекта, а не среди детей.
```

```work
Поиск по всей сцене прячет связи
`GameObject.Find("Door")` работает, пока дверь не переименовали. Методы вроде `FindAnyObjectByType` перебирают сцену, и из кода не видно, кто от кого зависит. В проектах связи делают явными: поле в Inspector, параметр метода `Init` или контейнер зависимостей вроде VContainer.

И ещё одна ловушка: `door?.Open()` для объектов Unity ненадёжен. Удалённый объект в C# ещё не `null`, поэтому пишут `if (door != null)`.
+ зависимость видно сразу в Inspector или в конструкторе
- поля приходится назначать, и при переносе префаба ссылки на сцену теряются
```

## Попробуй в проекте

Сделай `Door` с методом `Open`, который выключает объект, и две кнопки: одну с назначенной дверью, вторую с пустым полем. Нажми обе и прочитай ошибку: в ней должны быть имя поля и имя скрипта.

## Что запомнить

- Соседа находит `GetComponent`, один раз в `Awake`.
- Ссылку на чужой объект назначают в Inspector.
- Уничтоженный объект проверяют через `!= null`, а не через `?.`.
