# Abstract Factory

Ты научишься создавать целые семейства согласованных объектов.

## Архив Горизонта

На тёмной панели появлялась светлая кнопка: каждый элемент выбирали отдельно.

## Смесь стилей

```csharp
var button = theme == "dark" ? "тёмная кнопка" : "светлая кнопка";
var panel = "светлая панель"; // забыли проверить тему
```

## Одна фабрика на семейство

```csharp run
Render(new DarkFactory());
Render(new LightFactory());

static void Render(IThemeFactory theme)
{
    Console.WriteLine(theme.CreateButton());
    Console.WriteLine(theme.CreatePanel());
}

interface IThemeFactory
{
    string CreateButton();
    string CreatePanel();
}

class DarkFactory : IThemeFactory
{
    public string CreateButton() => "тёмная кнопка";
    public string CreatePanel() => "тёмная панель";
}

class LightFactory : IThemeFactory
{
    public string CreateButton() => "светлая кнопка";
    public string CreatePanel() => "светлая панель";
}
```

```text output
тёмная кнопка
тёмная панель
светлая кнопка
светлая панель
```

Тему выбирают один раз, и все элементы согласованы.

```quiz dp-q-101
Что гарантирует Abstract Factory?
- [x] Объекты одного семейства согласованы
- [ ] Объект существует в единственном числе
- [ ] Создание идёт асинхронно
> Одна фабрика отдаёт весь набор.
```

```text
Render → IThemeFactory ← DarkFactory, LightFactory
Каждая фабрика создаёт кнопку и панель одной темы
```

## Компромисс

Добавить новую тему легко: один класс. Добавить новый вид элемента сложно: придётся менять все фабрики.

```quiz dp-q-102
Что дорого менять в Abstract Factory?
- [x] Добавлять новый вид продукта
- [ ] Добавлять новое семейство
- [ ] Выбирать фабрику
> Новый метод нужен каждой фабрике.
```

## Что запомнить

- Семейство создаёт одна фабрика.
- Выбор темы происходит один раз.
- Новые виды продуктов затрагивают все фабрики.
