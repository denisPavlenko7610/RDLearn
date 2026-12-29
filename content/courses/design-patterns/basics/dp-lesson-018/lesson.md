# Facade: один вход в подсистемы

Чтобы запустить станцию, нужно позвать четыре класса в правильном порядке. Помнить об этом должен один код, а не все.

## Архив Горизонта

Запуск повторили в трёх местах. В одном связь включили раньше питания, и весь день станция молчала.

## Порядок в одном месте

```csharp run
var station = new StationFacade(new Power(), new Air(), new Radio());
station.Start();

class Power { public void On() => Console.WriteLine("питание"); }
class Air { public void Open(int level) => Console.WriteLine($"воздух {level}%"); }
class Radio { public void Connect(string channel) => Console.WriteLine($"связь: {channel}"); }

class StationFacade(Power power, Air air, Radio radio)
{
    public void Start()
    {
        power.On();
        air.Open(80);
        radio.Connect("главный");
    }
}
```

```text output
питание
воздух 80%
связь: главный
```

```diagram
Дежурный <actor> | нажимает одну кнопку | Client
StationFacade | знает порядок запуска | Facade
  Start()

Power | питание
  On()
Air | воздух
  Open(80)
Radio | связь
  Connect(…)
---
Дежурный -> StationFacade: Start()
StationFacade -> Power
StationFacade -> Air
StationFacade -> Radio
---
1. Дежурный > StationFacade: Дежурный вызывает один метод.
2. StationFacade > Power: Сначала питание.
3. StationFacade > Air: Потом воздух, на 80%.
4. StationFacade > Radio: И последней связь. Порядок записан в одном месте.
> Подсистемы остались доступны, но для обычного запуска знать о них не нужно.
```

Facade даёт простой вход для частого случая. Подсистемы остаются доступны: инженер, которому нужно открыть воздух на 20%, обратится к `Air` напрямую.

```quiz dp-q-183
Чем фасад отличается от адаптера?
- [x] Фасад упрощает доступ к нескольким классам, адаптер подгоняет один под нужный интерфейс
- [ ] Фасад запрещает обращаться к подсистемам напрямую
- [ ] Адаптер работает только с чужими библиотеками, а фасад со своими
> Фасад сам придумывает удобный интерфейс, а адаптер выполняет уже заданный.
```

## Если шаг сорвался

Фасад знает порядок, значит, он же знает, что нужно отменить. Молча вернуть «готово» нельзя, оставить станцию наполовину включённой — тоже.

```csharp run
using System.Collections.Generic;

var station = new StationFacade();
try
{
    station.Start(radioWorks: false);
}
catch (InvalidOperationException error)
{
    Console.WriteLine($"запуск отменён: {error.Message}");
}

class StationFacade
{
    public void Start(bool radioWorks)
    {
        var undo = new Stack<Action>();
        try
        {
            Console.WriteLine("питание включено");
            undo.Push(() => Console.WriteLine("питание выключено"));
            Console.WriteLine("воздух открыт");
            undo.Push(() => Console.WriteLine("воздух закрыт"));
            if (!radioWorks)
                throw new InvalidOperationException("нет связи");
        }
        catch
        {
            while (undo.Count > 0) undo.Pop()();
            throw;
        }
    }
}
```

```text output
питание включено
воздух открыт
воздух закрыт
питание выключено
запуск отменён: нет связи
```

`Stack` отдаёт последнее добавленное первым, поэтому шаги отменяются в обратном порядке. `throw;` передаёт ошибку клиенту.

```bug
Клиент видит «станция работает», хотя связи нет. Какая строка обманывает?
---
public bool Start()
{
    power.On();
    try { radio.Connect("главный"); }
    catch (Exception) { } <-
    return true;
}
> Пустой `catch` проглотил отказ. Фасад упрощает вызов, но не скрывает, что работа не сделана.
```

## Где граница

```quiz dp-q-184
В `StationFacade` добавили расчёт зарплаты смены. Что пошло не так?
- [x] Фасад превращается в класс, который делает всё
- [ ] Зарплату нужно считать в `Power`
- [ ] Всё верно: фасад и нужен, чтобы собирать всё вместе
> Фасад координирует готовые части. Правила остаются в них самих или в отдельном классе.
```

Если подсистема одна и вызов один, фасад лишь повторит его под другим именем.

## Что запомнить

- Фасад хранит порядок работы подсистем в одном месте.
- При сбое он отменяет сделанное и сообщает об ошибке.
- Правил предметной области в фасаде нет.
