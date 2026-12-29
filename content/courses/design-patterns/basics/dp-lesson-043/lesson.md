# Как выбрать паттерн

Ты научишься выбирать по тому, что меняется.

## Архив Горизонта

Команда спорила: State это или Strategy, и обе стороны рисовали одинаковые диаграммы.

## Похожая структура, разное намерение

```text
Strategy: вызывающий выбирает алгоритм снаружи.
State:    объект сам переходит из состояния в состояние.
```

```csharp run
var sorter = new Sorter(value => value.ToUpperInvariant());
Console.WriteLine(sorter.Run("стратегия"));

var lamp = new Lamp();
Console.WriteLine(lamp.Press());
Console.WriteLine(lamp.Press());

class Sorter(Func<string, string> format)
{
    public string Run(string text) => format(text);
}

class Lamp
{
    private bool on;
    public string Press()
    {
        on = !on;
        return on ? "горит" : "погасла";
    }
}
```

```text output
СТРАТЕГИЯ
горит
погасла
```

## Adapter и Decorator

Adapter **меняет интерфейс**, чтобы чужой класс подошёл. Decorator **сохраняет интерфейс** и добавляет поведение.

```quiz dp-q-431
Что отличает State от Strategy?
- [x] Кто и когда меняет поведение
- [ ] Число методов
- [ ] Использование интерфейса
> В State переходы внутри объекта.
```

```quiz dp-q-432
Какой паттерн сохраняет интерфейс и добавляет поведение?
- [x] Decorator
- [ ] Adapter
- [ ] Facade
> Adapter, наоборот, меняет интерфейс.
```

## Вопросы перед выбором

Что меняется? Кто это выбирает? Меняется ли это во время работы? Хватит ли функции?

## Что запомнить

- Диаграмма мало что говорит без намерения.
- Выбор идёт от изменчивости.
- Простое решение — тоже выбор.
