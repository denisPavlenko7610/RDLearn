# Столкновения и зоны

Монета собирается, мина взрывается, дверь открывается перед героем. Во всех трёх случаях игра должна заметить, что два объекта встретились.

## Архив Горизонта

Вера запустила маршрут с автоматической дверью: тестовый персонаж каждый раз врезается в неё, а потом перескакивает на другую сторону. Дверь должна замечать приближение, не становясь препятствием.

## Стена или зона

Галочка **Is Trigger** у коллайдера меняет его смысл.

| | Is Trigger выключен | Is Trigger включён |
|---|---|---|
| Проходит ли герой | нет, упирается | да, свободно |
| Что вызывает Unity | `OnCollisionEnter` | `OnTriggerEnter` |
| Примеры | стена, пол, ящик | монета, дверь, поле лечения |

```csharp
using UnityEngine;

public class SlidingDoor : MonoBehaviour
{
    [SerializeField] private GameObject panel;
    private int visitors;

    private void OnTriggerEnter(Collider other)
    {
        if (!other.CompareTag("Player")) return;
        visitors++;
        panel.SetActive(false);
    }

    private void OnTriggerExit(Collider other)
    {
        if (!other.CompareTag("Player")) return;
        visitors--;
        if (visitors == 0) panel.SetActive(true);
    }
}
```

1. Создай пустой объект `Door` с большим **Box Collider** и включи **Is Trigger**.
2. Внутрь положи куб `Panel`: это сама створка.
3. Повесь скрипт на `Door`, перетащи `Panel` в поле.
4. Герою в Inspector поставь **Tag → Player**.

```quiz un-q-141
Зачем считать гостей, а не просто закрыть дверь в `OnTriggerExit`?
- [x] Один вышел, а второй ещё в зоне
- [ ] Чтобы дверь открывалась быстрее
- [ ] Иначе OnTriggerExit не вызовется
> Без счётчика дверь захлопнулась бы перед носом второго игрока.
```

## Почему ничего не вызывается

```order
Метод на месте, а сообщения нет. Проверь от частого к редкому.
1. У обоих объектов есть коллайдер
2. Хотя бы у одного есть Rigidbody или CharacterController
3. Is Trigger подходит к методу: зона для OnTrigger, стена для OnCollision
4. Слоям разрешено встречаться: Project Settings → Physics → Layer Collision Matrix
> Имя метода Unity ищет буква в букву: `OnTriggerEnter`, а для 2D `OnTriggerEnter2D`.
```

```bug
Монета исчезает от чего угодно, даже от упавшего ящика. Где не хватает проверки?
---
private void OnTriggerEnter(Collider other)
{
    Destroy(gameObject); <-
}
> Зона замечает всех. Сначала спрашивают, кто вошёл: по тегу, слою или нужному компоненту.
```

## Насколько сильно ударились

В `OnCollisionEnter` приходит подробный отчёт о столкновении:

```csharp
private void OnCollisionEnter(Collision collision)
{
    float hit = collision.relativeVelocity.magnitude;
    if (hit > 6f) Debug.Log($"Ящик разбит, удар {hit}");
}
```

```compare unity
private void OnTriggerEnter(Collider other)
{
    if (other.CompareTag("Player")) Open();
}
=== unreal
Zone->OnComponentBeginOverlap.AddDynamic(this, &ADoor::HandleEnter);
> Подписываться не нужно: Unity вызывает метод по имени. Overlap здесь называется Trigger, а Block обычным коллайдером.
=== godot
func _on_body_entered(body: Node3D) -> void:
	if body.is_in_group("player"): open()
> Отдельного `Area3D` нет: любой коллайдер становится зоной по галочке Is Trigger. А группа похожа на тег, только тег у объекта один.
=== roblox
zone.Touched:Connect(function(part)
    if part.Parent:FindFirstChild("Humanoid") then open() end
end)
> `CanCollide = false` это Is Trigger. И срабатывает вход один раз на объект, а не на каждую часть тела.
```

```work
Спрашивают не «кто ты», а «что ты умеешь»
Мине всё равно, игрок перед ней, враг или бочка. Ей важно, можно ли нанести урон. Поэтому вместо списка тегов ищут компонент или интерфейс. Новый разрушаемый предмет заработает без единой правки в мине.
+ новые объекты подключаются сами
- у модели из десятка коллайдеров компонент может висеть на родителе, и его нужно искать выше
--- csharp
if (other.TryGetComponent(out IDamageable target))
    target.TakeDamage(20);
```

## Попробуй в проекте

Пройди через дверь и отойди так, чтобы капсула героя целиком вышла из зоны. Проверь, что створка закрылась.

Сделай монету из сферы с Is Trigger. При касании героя она должна исчезнуть и вывести счёт в Console. Сначала урони на монету ящик с Rigidbody без тега Player. Монета должна остаться, а счёт не измениться. Убери ящик и пройди через монету героем. Проверь, что счёт вырос только один раз.

## Что запомнить

- Is Trigger превращает стену в зону.
- Для сообщений нужны два коллайдера и хотя бы одно физическое тело.
- Сначала проверяют, кто вошёл, потом действуют.
