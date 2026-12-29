# Порядок вызовов: Awake, OnEnable, Start

Маяк просит у пульта номер канала, а пульт ещё не проснулся. Ошибка `NullReferenceException` в первую секунду игры почти всегда про порядок.

## Архив Горизонта

Марк проверяет пуск смены по часам. «Сначала каждый включает своё. Потом все говорят друг с другом. Наоборот пробовали, полночи искали, кто не ответил».

## Три ступени

```diagram
Awake <step> | проснулся | один раз
OnEnable <step> | включился | при каждом включении
Start <step> | перед первым кадром | один раз
Update <step> | каждый кадр

OnDisable <step> | выключился | при каждом выключении
OnDestroy <step> | удалён | один раз
---
Awake -> OnEnable
OnEnable -> Start
Start -> Update
Update -> OnDisable
OnDisable -> OnDestroy
---
1. Awake: Находим свои компоненты и готовим данные.
2. Awake > OnEnable: Подписываемся на события и включаем ввод.
3. OnEnable > Start: К этому моменту `Awake` выполнен у всех объектов сцены. Можно обращаться к другим.
4. Start > Update: Идёт игра.
5. Update > OnDisable: Объект выключили. Отписываемся от всего, на что подписались.
6. OnDisable > OnDestroy: Объект удалён, освобождаем то, что взяли.
> Своё готовят в Awake, к другим обращаются в Start.
```

```csharp
public class Beacon : MonoBehaviour
{
    [SerializeField] private Console console;
    private Light lamp;

    private void Awake() => lamp = GetComponent<Light>();
    private void OnEnable() => console.AlarmRaised += Flash;
    private void OnDisable() => console.AlarmRaised -= Flash;
    private void Start() => lamp.enabled = console.IsOnline;

    private void Flash() => lamp.intensity = 8f;
}
```

```quiz un-q-071
Почему `console.IsOnline` спрашивают в `Start`, а не в `Awake`?
- [x] Пульт мог ещё не выполнить свой Awake
- [ ] В Awake нельзя читать поля
- [ ] Start работает быстрее
> Порядок `Awake` у разных объектов заранее не известен. А `Start` начинается, когда проснулись все.
```

```order
Объект включён с начала сцены, потом его выключили и снова включили. Расставь вызовы.
1. Awake
2. OnEnable
3. Start
4. OnDisable
5. OnEnable
> `Awake` и `Start` второй раз не вызываются. Поэтому подписка живёт в паре OnEnable и OnDisable.
```

## Static помнит прошлую игру

В новом проекте Unity 7 при нажатии Play перезагружается только сцена, а сам код остаётся в памяти. Запуск почти мгновенный, но статические поля сохраняют значения с прошлого раза:

```csharp
public class Score : MonoBehaviour
{
    public static int Total;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
    private static void Clear() => Total = 0;
}
```

Метод с этим атрибутом Unity вызывает перед каждым запуском игры. Без него второй Play начнётся со счётом от первого. В готовой игре такого не случается, поэтому ошибку легко не понять.

```compare unity
private void Awake() { }
private void Start() { }
=== unreal
virtual void PostInitializeComponents() override;
virtual void BeginPlay() override;
> `Start` близок к `BeginPlay`, а `Awake` к `PostInitializeComponents`. Модификатор `override` не пишут.
=== godot
func _enter_tree() -> void: pass
func _ready() -> void: pass
> `_ready` сначала срабатывает у детей. В Unity порядок `Awake` у разных объектов не обещан, на дерево не рассчитывай.
=== roblox
CollectionService:GetInstanceAddedSignal("Beacon"):Connect(setup)
> Ждать появления объектов через `WaitForChild` не нужно: к `Start` вся сцена на месте.
```

```work
Забытая отписка — самая тихая утечка
Объект удалили, а событие держит на него ссылку. Память не освобождается, а при следующем сигнале летит ошибка про уничтоженный объект. Поэтому подписку и отписку пишут сразу парой, ещё до самого обработчика.

Если порядок между двумя скриптами всё же важен, его не подбирают наугад в **Script Execution Order**. Один объект явно запускает остальных: сначала сохранение, потом игрок, потом интерфейс.
```

## Попробуй в проекте

Напиши `Debug.Log` во всех шести методах, запусти игру и выключи объект галочкой, потом включи. Сверь строки в Console со схемой.

## Что запомнить

- `Awake` для себя, `Start` для разговора с другими.
- Подписка в `OnEnable`, отписка в `OnDisable`.
- Статические поля в Unity 7 сбрасывают сами.
