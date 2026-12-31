# Update и время кадра

На мониторе в 144 герца тележка едет почти в пять раз быстрее, чем на ноутбуке с 30 кадрами. Код один и тот же, и он неправильный.

## Архив Горизонта

На рабочей станции тележка доезжает до дока, на слабом терминале — едва трогается. Сэм записал оба прогона и хочет сравнить маршрут, а не скорость компьютеров.

## Шаг за кадр и шаг за секунду

`Update` вызывается перед каждым кадром. Сколько их будет за секунду, зависит от компьютера, поэтому шаг умножают на время кадра:

```csharp
using UnityEngine;

public class Cart : MonoBehaviour
{
    [SerializeField] private float speed = 2f;

    private void Update()
    {
        transform.position += Vector3.right * (speed * Time.deltaTime);
    }
}
```

`Time.deltaTime` это сколько секунд прошло с прошлого кадра. Кадры редкие, значит число больше и шаг длиннее.

| За одну секунду | 30 кадров | 144 кадра |
|---|---|---|
| `+= 0.02f` | 0,6 м | 2,88 м |
| `+= speed * Time.deltaTime` | 2 м | 2 м |

Проверим числа без Unity, обычной программой:

```predict un-q-081
Скорость 4 метра в секунду, прошло два кадра. Где тележка?
---
float speed = 4f;
float position = 0f;
foreach (float delta in new[] { 0.125f, 0.25f })
    position += speed * delta;
Console.WriteLine(position);
= 1.5
> Прошло 0,375 секунды, умножаем на 4. Хватило бы и одного длинного кадра: путь зависит от времени, а не от числа шагов.
```

```quiz un-q-082
Кадров стало вдвое меньше. Что произошло с `Time.deltaTime`?
- [x] Стало примерно вдвое больше
- [ ] Стало вдвое меньше
- [ ] Не изменилось
> Кадры реже, промежуток между ними длиннее.
```

```bug
Тележка должна проезжать 2 метра в секунду, а почти стоит. Какая строка лишняя?
---
float step = speed * Time.deltaTime;
transform.position += Vector3.right * step * Time.deltaTime; <-
> На время уже умножили, второй раз не нужно.
```

## Таймер на том же числе

Из `deltaTime` складывают и секунды. Вспышка раз в секунду:

```csharp
private float untilFlash = 1f;

private void Update()
{
    untilFlash -= Time.deltaTime;
    if (untilFlash > 0f) return;

    lamp.enabled = !lamp.enabled;
    untilFlash += 1f;
}
```

Прибавляют секунду, а не записывают её заново: иначе лишние миллисекунды кадра каждый раз терялись бы, и часы отставали.

```compare unity
private void Update()
{
    transform.position += Vector3.right * (speed * Time.deltaTime);
}
=== unreal
void ACart::Tick(float DeltaTime)
{
    AddActorWorldOffset(FVector(Speed * DeltaTime, 0, 0));
}
> Время кадра не приходит параметром, его берут из `Time.deltaTime`. Скорость считают в метрах, а не в сантиметрах.
=== godot
func _process(delta: float) -> void:
	position.x += speed * delta
> `delta` лежит в `Time.deltaTime`. И `transform.position.x += 1` не скомпилируется: вектор меняют целиком.
=== roblox
RunService.PreSimulation:Connect(function(delta)
    cart.Position += Vector3.new(speed * delta, 0, 0)
end)
> Подписываться не нужно: Unity сама вызывает `Update` у каждого компонента, где он есть.
```

```work
Пустой Update тоже стоит времени
Unity вызывает `Update` у каждого компонента, где он написан, даже если внутри пусто. На сотне объектов это незаметно, на пяти тысячах уже видно в профилировщике. Шаблон скрипта создаёт пустой `Update` сам, поэтому ненужный удаляют сразу.

То, что меняется по событию, в `Update` не проверяют: полоску здоровья обновляют, когда пришёл урон, а не 144 раза в секунду.
```

## Попробуй в проекте

Поставь `Application.targetFrameRate = 20;` в `Awake` и засеки, за сколько секунд тележка проедет 10 метров. Потом поставь 120 и засеки ещё раз. Время должно совпасть.

## Что запомнить

- `Update` вызывается каждый кадр, кадров бывает разное число.
- Скорость в секунду умножают на `Time.deltaTime` один раз.
- Таймер собирают из того же `deltaTime`.
