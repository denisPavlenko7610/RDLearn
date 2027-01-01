# Создание и удаление объектов

Пули, монеты и враги не стоят в сцене заранее. Они появляются во время игры, и если их не убирать, через десять минут их будет тысяча.

## Архив Горизонта

В прототипе остались тележки с прошлых тестов. Рен пересчитал их утром: после каждого прогона на путях остаётся всё больше старых макетов.

## Запуск из префаба

На сферу добавь `SignalFlare.cs`, сохрани её как префаб и убери исходную сферу со сцены. Добавь `FlareLauncher.cs` на пустой объект, назначь префаб в Flare Prefab и перетащи Transform точки запуска в Muzzle. В режиме Play выбери «Запустить» в меню компонента FlareLauncher.

```csharp
using UnityEngine;

[RequireComponent(typeof(Light))]
public class SignalFlare : MonoBehaviour
{
    public void Ignite(Color color) => GetComponent<Light>().color = color;
}
```

```csharp
using UnityEngine;

public class FlareLauncher : MonoBehaviour
{
    [SerializeField] private SignalFlare flarePrefab;
    [SerializeField] private Transform muzzle;

    [ContextMenu("Запустить")]
    public void Launch()
    {
        SignalFlare flare = Instantiate(flarePrefab, muzzle.position, muzzle.rotation);
        flare.Ignite(Color.red);
        Destroy(flare.gameObject, 3f);
    }
}
```

- `Instantiate` создаёт копию префаба в нужном месте и сразу возвращает её компонент.
- Поле имеет тип `SignalFlare`, а не `GameObject`: искать компонент после создания не нужно.
- `Destroy(объект, 3f)` удалит ракету через три секунды.

```quiz un-q-101
Почему в поле кладут префаб из папки Project, а не ракету из сцены?
- [x] Ракету из сцены могут удалить, и копировать станет нечего
- [ ] Объекты сцены копировать нельзя
- [ ] Префаб создаётся быстрее
> Файл префаба не исчезнет во время игры.
```

```bug
Ракета долетела, но на её месте висит невидимый объект и звук. Какая строка виновата?
---
SignalFlare flare = Instantiate(flarePrefab);
flare.Ignite(Color.red);
Destroy(flare); <-
> Удалился только компонент `SignalFlare`. Чтобы убрать всё, удаляют `flare.gameObject`.
```

## Удаление не мгновенное

`Destroy` помечает объект, а исчезнет он в конце кадра. До этого он ещё в сцене, хотя проверка `flare == null` уже скажет «да».

```order
Пуля попала во врага. Расставь, что происходит.
1. Вызван Destroy(enemy.gameObject)
2. Проверка enemy == null уже истинна
3. Кадр заканчивается
4. Вызывается OnDestroy, объект исчезает из Hierarchy
> Поэтому после `Destroy` метод продолжает работать. Если дальше ничего делать не нужно, ставят `return`.
```

```compare unity
SignalFlare flare = Instantiate(flarePrefab, muzzle.position, muzzle.rotation);
Destroy(flare.gameObject, 3f);
=== unreal
AFlare* Flare = GetWorld()->SpawnActor<AFlare>(FlareClass, Muzzle->GetComponentTransform());
Flare->SetLifeSpan(3.f);
> `Instantiate` копирует готовый объект со всеми настройками, а не создаёт новый по классу.
=== godot
var flare := FLARE.instantiate()
add_child(flare)
get_tree().create_timer(3.0).timeout.connect(flare.queue_free)
> Добавлять в дерево не нужно: `Instantiate` сразу ставит объект в сцену. А `Destroy` ждёт конца кадра, как `queue_free`.
=== roblox
local flare = ServerStorage.Flare:Clone()
flare.Parent = workspace
Debris:AddItem(flare, 3)
> `Instantiate` это `Clone` вместе с назначением `Parent`, а `Destroy` со временем работает как `Debris`.
```

```work
Сотни пуль не создают, а переиспользуют
Каждые `Instantiate` и `Destroy` тратят время и оставляют мусор, который потом убирает сборщик. В шутере это заметно рывками. Поэтому пулю не удаляют, а выключают и кладут в пул, откуда её возьмёт следующий выстрел. В Unity пул уже есть, называется `ObjectPool`.
+ нет рывков при плотной стрельбе
- вернувшийся объект помнит прошлую жизнь: скорость, цвет и подписки сбрасывают вручную
--- csharp
SignalFlare flare = pool.Get();
pool.Release(flare);
```

## Попробуй в проекте

Запусти десять ракет подряд и смотри в Hierarchy. Через три секунды после последней список должен вернуться к прежнему виду. Потом убери строку с `Destroy` и посмотри, во что это превратится за минуту.

## Что запомнить

- `Instantiate(префаб, место, поворот)` создаёт копию.
- Удаляют `gameObject`, а не компонент.
- `Destroy` срабатывает в конце кадра.
