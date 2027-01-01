# Abstract Factory: согласованные семейства

Обычная фабрика следит за одним объектом. А что, если объекты должны подходить друг к другу?

## Архив Горизонта

На ночной панели горела ослепительно белая кнопка. Тему для каждого элемента выбирали отдельно, и один `if` забыли.

## Смесь стилей

```csharp run
bool night = true;
var panel = night ? "тёмная панель" : "светлая панель";
var button = night ? "тёмная кнопка" : "светлая кнопка";
var text = "тёмный текст";
Console.WriteLine($"{panel}, {button}, {text}");
```

```text output
тёмная панель, тёмная кнопка, тёмный текст
```

Тёмный текст на тёмной панели не прочитать. Каждый элемент по отдельности верен, а вместе они не сочетаются. Правило «всё из одной темы» нигде не записано.

## Фабрика семейства

Abstract Factory создаёт группу связанных объектов. Выбор делают один раз: берут фабрику, и всё, что она создаст, подойдёт друг к другу.

```csharp run
Draw(new NightTheme());
Draw(new DayTheme());

static void Draw(ITheme theme)
{
    IPanel panel = theme.CreatePanel();
    IButton button = theme.CreateButton();
    Console.WriteLine($"{panel.Render()} + {button.Render()}");
}

interface IPanel { string Render(); }
interface IButton { string Render(); }

interface ITheme
{
    IPanel CreatePanel();
    IButton CreateButton();
}

class NightTheme : ITheme
{
    public IPanel CreatePanel() => new NightPanel();
    public IButton CreateButton() => new NightButton();
}

class DayTheme : ITheme
{
    public IPanel CreatePanel() => new DayPanel();
    public IButton CreateButton() => new DayButton();
}

class NightPanel : IPanel { public string Render() => "тёмная панель"; }
class NightButton : IButton { public string Render() => "янтарная кнопка"; }
class DayPanel : IPanel { public string Render() => "белая панель"; }
class DayButton : IButton { public string Render() => "синяя кнопка"; }
```

```text output
тёмная панель + янтарная кнопка
белая панель + синяя кнопка
```

```diagram
Draw() <actor> | рисует экран | Client
ITheme <interface> | семейство деталей | Abstract Factory
  CreatePanel()
  CreateButton()

NightTheme | ночная смена
DayTheme | дневная смена

NightPanel | тёмная
NightButton | янтарная
DayPanel | белая
DayButton | синяя
---
Draw() -> ITheme: дай детали
NightTheme => ITheme
DayTheme => ITheme
NightTheme ..> NightPanel
NightTheme ..> NightButton
DayTheme ..> DayPanel
DayTheme ..> DayButton
---
1. Draw() > ITheme: Экран просит панель и кнопку, не выбирая цвет.
2. ITheme > NightTheme: Ночью за договором стоит `NightTheme`.
3. NightTheme > NightPanel: Она создаёт тёмную панель…
4. NightTheme > NightButton: …и янтарную кнопку к ней. Детали из разных тем не смешаются.
> Одна тема создаёт всё семейство, поэтому тёмная панель не встретится с белой кнопкой.
```

`Draw` не упоминает ни одного конкретного класса, и смешать темы в нём невозможно.

```quiz dp-q-103
Чем Abstract Factory отличается от Factory Method?
- [x] Создаёт несколько связанных объектов, а не один
- [ ] Она всегда объявлена через `abstract class`
- [ ] Она не использует интерфейсы
> Слово «абстрактная» — о том, что клиент знает фабрику по общему типу, а не о ключевом слове.
```

## Что легко добавить, а что трудно

Новая тема — это новая фабрика и её элементы, старый код не меняется. А вот новый вид элемента, например ползунок, требует метода в `ITheme` и правки всех фабрик.

```csharp run broken
ITheme theme = new DayTheme();
Console.WriteLine(theme.CreateButton());

interface ITheme
{
    string CreateButton();
    string CreateSlider();
}

class DayTheme : ITheme
{
    public string CreateButton() => "синяя кнопка";
}
```

Компилятор хотя бы перечислит фабрики, где ползунка нет. Допиши метод `CreateSlider`, и программа соберётся.

```quiz dp-q-104
Состав элементов меняется каждую неделю, а тема всего одна. Стоит ли вводить Abstract Factory?
- [x] Нет: паттерн удобен, когда растёт число семейств, а не элементов
- [ ] Да: она упростит добавление элементов
- [ ] Да: без неё нельзя создать кнопку
> Паттерн фиксирует список элементов и облегчает добавление семейств. Здесь всё наоборот.
```

В играх так собирают биомы (враг, дерево, музыка), в приложениях — реализации под разные базы данных: соединение, команда и параметр должны быть от одного поставщика.

## Одна тема для всего ответа

Обработчик получает фабрику theme. Для ночной темы ожидаем тёмную панель и янтарную кнопку. Что нужно заменить, чтобы оба элемента стали дневными?

```compare aspnet
var panel = theme.CreatePanel().Render();
var button = theme.CreateButton().Render();
return Results.Json(new { panel, button });
=== express
const panel = theme.createPanel().render();
const button = theme.createButton().render();
return res.json({ panel, button });
> Оба вызова идут через один объект. Если передать две независимые функции создания, их придётся согласовывать отдельно.
=== fastapi
parts = {"panel": theme.create_panel().render(),
         "button": theme.create_button().render()}
return parts
> Фабрику можно получить через зависимость обработчика. Тест подставляет дневную тему и проверяет сразу оба поля.
=== django
parts = {"panel": theme.create_panel().render(),
         "button": theme.create_button().render()}
return JsonResponse(parts)
> Представление выбирает тему один раз на запрос. Переключение темы другого пользователя не должно менять эту пару.
=== spring
var panel = theme.createPanel().render();
var button = theme.createButton().render();
return ResponseEntity.ok(Map.of("panel", panel, "button", button));
> Контроллер знает методы фабрики. Имена классов дневных и ночных элементов остаются внутри её реализаций.
```

```work
Темы оформления
Самый живой пример семейства это тёмная и светлая тема: кнопка, фон и текст должны быть из одного набора. Второй пример: провайдер базы данных, где соединение, команда и транзакция тоже ходят только вместе. Если вещи можно смешивать без вреда, фабрика семейства не нужна.
```

## Что запомнить

- Одна фабрика — одно согласованное семейство.
- Новое семейство добавить легко, новый вид продукта — дорого.
- Если семейство одно, паттерн не нужен.
