# Первый состав Reflex

Собери корневую область приложения: в ней лежат службы, которыми пользуются разные сцены.

## Архив Горизонта

Мира проверяет новый симулятор маршрута. Один и тот же журнал нужен и на перроне, и в депо, но пока каждая сцена заводит собственную копию.

## Закрепи пакет

В уроках используется Unity 7 и Reflex 14.5.0. Зафиксированная версия нужна, чтобы пример не менялся вслед за новой сборкой пакета.

В Unity открой Package Manager, выбери добавление пакета по Git URL и укажи:

```text
https://github.com/gustavopsantos/reflex.git?path=/Assets/Reflex/#14.5.0
```

После установки проверь, что Package Manager показывает Reflex 14.5.0. Не подключай пакет по ветке `main`: так другой компьютер может получить другую версию.

## Где собирается приложение

Контейнер хранит правила создания объектов и сами созданные службы. Reflex собирает корневой контейнер из `RootScope`, а отдельные сцены могут получить дочернюю область со своими добавочными правилами.

Создай prefab `RootScope` через меню Assets → Create → Reflex → RootScope. Убедись, что на prefab есть компонент `ContainerScope`, и добавь туда же компонент-установщик: `MonoBehaviour`, реализующий `IInstaller`. Reflex найдёт установщик на prefab при сборке корневого контейнера.

```csharp
using Reflex.Core;
using UnityEngine;

public sealed class RootInstaller : MonoBehaviour, IInstaller
{
    public void InstallBindings(ContainerBuilder builder)
    {
        builder.RegisterValue("Смена принята");
    }
}
```

`RegisterValue` кладёт в контейнер уже созданное значение. Такая регистрация всегда ведёт себя как одиночный экземпляр; вариантами срока жизни займёмся позже.

Теперь создай asset `ReflexSettings` через Assets → Create → Reflex → Settings прямо в `Assets/Resources` и добавь prefab `RootScope` в список `RootScopes`. Сам prefab может лежать где угодно; только настройки должны быть прямо в `Resources`, а не во вложенной папке.

```quiz reflex-q-001
Где Reflex найдёт настройки запуска?
- [ ] В любой папке проекта, если назвать файл ReflexSettings
- [x] В Assets/Resources, если создать ReflexSettings прямо в этой папке
- [ ] На каждом объекте с MonoBehaviour
> Reflex загружает настройки из Resources. Вложенная папка меняет адрес ресурса, поэтому здесь нужна именно Assets/Resources.
```

## Область сцены

В нужной сцене создай один корневой объект `SceneScope` через меню Hierarchy → Reflex → SceneScope и проверь, что на нём есть `ContainerScope`. Установщик на корневом prefab задаёт общие регистрации; установщик на объекте `SceneScope` добавит то, что относится только к этой сцене. Пока оставь сценовую область без дополнительных регистраций.

У компонента-потребителя пометь поле атрибутом `Inject`. Reflex заполнит его, когда объект попадёт в область:

```csharp
using System.Collections.Generic;
using Reflex.Attributes;
using UnityEngine;

public sealed class ShiftBoard : MonoBehaviour
{
    [Inject] private readonly IEnumerable<string> _messages;

    private void Start()
    {
        Debug.Log(string.Join(" ", _messages));
    }
}
```

Повесь `ShiftBoard` на объект сцены и запусти Play Mode. В Console должна появиться строка из корневой регистрации. `IEnumerable<string>` здесь позволяет получить все зарегистрированные строки, а не только одну.

## Попробуй в проекте

1. Создай проект на Unity 7 и установи Reflex 14.5.0 по закреплённому адресу.
2. Собери prefab с `ContainerScope` и `RootInstaller`, asset `ReflexSettings` и объект `SceneScope` с `ContainerScope`; добавь `ShiftBoard` на объект сцены.
3. Проверь в Play Mode, что строка появилась один раз. После изменения настройки перезапусти сцену и проверь результат ещё раз.

Ручная проверка: версия пакета зафиксирована; ошибок компиляции нет; в Console появилась ожидаемая строка. Это проверка в редакторе, не автоматический тест сайта.

## Если строка не появилась

```csharp
public sealed class ShiftBoard : MonoBehaviour
{
    private IEnumerable<string> _messages;
}
```

Без `[Inject]` поле остаётся обычным полем компонента. Также проверь, что объект с `ShiftBoard` находится в сцене с `SceneScope`, а `RootScope` добавлен в `ReflexSettings`.

## В реальной разработке

Корневая область подходит для служб, которые нужны нескольким сценам: например, журнала, настроек или выбранного профиля. Ссылка на объект конкретной сцены в такой службе создаёт ненужную связь и может удерживать старую сцену.

## Что запомнить

- Закрепляй версию пакета и собирай общие регистрации в `RootScope`.
- `ReflexSettings` лежит прямо в `Assets/Resources`.
- Для внедрения в объекте сцены нужна область `SceneScope`.