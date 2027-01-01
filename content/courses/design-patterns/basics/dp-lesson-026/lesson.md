# Memento: снимок состояния

Чтобы вернуться в прошлое, нужно его запомнить. Причём так, чтобы никто не подправил.

## Архив Горизонта

Точку сохранения сделали перед бурей. После загрузки у станции оказалось ноль энергии, как после бури: снимок хранил ссылку, а не значения.

## Объект снимает сам себя

```csharp run
using System.Collections.Generic;
using System.Linq;

var station = new Station();
var snapshot = station.Save();
station.Storm();
Console.WriteLine(station);
station.Restore(snapshot);
Console.WriteLine(station);

class Station
{
    private int energy = 100;
    private readonly List<string> open = new() { "док", "шлюз" };

    public void Storm()
    {
        energy = 0;
        open.Clear();
    }

    public Memento Save() => new(energy, open.ToArray());

    public void Restore(Memento memento)
    {
        energy = memento.Energy;
        open.Clear();
        open.AddRange(memento.Open);
    }

    public override string ToString() => $"энергия {energy}, открыто: {string.Join(", ", open)}";

    public record Memento(int Energy, string[] Open);
}
```

```text output
энергия 0, открыто: 
энергия 100, открыто: док, шлюз
```

Memento — снимок внутреннего состояния. Создать и прочитать его умеет только сам объект, а тот, кто хранит снимки, внутрь не заглядывает. Поэтому поля `Station` остались закрытыми.

```diagram
История <data> | стек снимков | Caretaker
Station | станция | Originator
  Save()
  Restore(memento)

Memento <record> | снимок | Memento
  Energy = 100
  Open = док, шлюз
---
История -> Memento: хранит
Station ..> Memento: создаёт и читает
---
1. Station > Memento: До бури станция сама снимает своё состояние.
2. История > Memento: История кладёт снимок на полку и не заглядывает внутрь.
3. Station: Буря: энергия 0, всё закрыто.
4. Station > Memento: `Restore` возвращает станцию к снимку: энергия 100, док и шлюз открыты.
> Что именно хранит снимок, знает только станция. Истории это знать не нужно.
```

```quiz dp-q-263
Почему в снимок положили `open.ToArray()`, а не сам `open`?
- [x] Иначе `Storm` очистил бы список и в снимке
- [ ] Массив занимает меньше памяти, чем число
- [ ] Записи не умеют хранить списки
> Снимок независим от будущего объекта. То же правило, что у глубокой копии: изменяемые части копируют.
```

## История снимков

```csharp run
using System.Collections.Generic;

int value = 10;
var history = new Stack<int>();
foreach (int change in new[] { 5, 7 })
{
    history.Push(value);
    value += change;
}
Console.WriteLine($"сейчас {value}");
while (history.TryPop(out int previous))
{
    value = previous;
    Console.WriteLine($"отмена: {value}");
}
```

```text output
сейчас 22
отмена: 15
отмена: 10
```

Снимок делают до изменения. Если сделать после, первая отмена ничего не изменит.

## Command или Memento

```pairs
Соедини способ отмены и его цену.
Command с Undo = мало памяти, но каждому действию нужно обратное
Memento = обратное действие не нужно, но хранится всё состояние
снимок раз в сто команд = середина: откат к снимку и повтор команд
> Для рисунка в сто мегабайт копия на каждый штрих невозможна. Для формы из пяти полей снимок проще всего.
```

```csharp run
long snapshotKb = 200, steps = 500;
Console.WriteLine($"история целиком: {snapshotKb * steps / 1024} МБ");
Console.WriteLine($"последние 20 шагов: {snapshotKb * 20 / 1024.0:F1} МБ");
```

```text output
история целиком: 97 МБ
последние 20 шагов: 3.9 МБ
```

Поэтому историю ограничивают: держат последние несколько снимков.

```quiz dp-q-264
Состояние — неизменяемая запись. Что нужно, чтобы сделать снимок?
- [x] Просто запомнить ссылку на неё
- [ ] Скопировать каждое поле
- [ ] Превратить запись в JSON
> Запись не изменится, значит, прошлое в безопасности. Каждое изменение создаёт новую запись через `with`, а старые копятся в истории.
```

## Можно ли повторно использовать снимок

Станция начинает со 100 единиц энергии и двумя открытыми отсеками. Сохрани состояние, вызови бурю и восстанови станцию. Повтори бурю и восстановление из того же снимка. Какая ошибка проявится, если станция начнёт менять список внутри снимка?

```compare aspnet
var saved = station.Save();
station.Storm();
station.Restore(saved);
return Results.Ok(station.Save().Energy);
=== express
const saved = station.save();
station.storm();
station.restore(saved);
return res.json(station.save().energy);
> Объявление const защищает привязку saved. Массив внутри объекта по-прежнему можно изменить.
=== fastapi
saved = station.save()
station.storm()
station.restore(saved)
return station.save().energy
> Сравни также имена отсеков до бури и после восстановления. Энергия может вернуться к 100 даже при потере списка.
=== django
saved = station.save()
station.storm()
station.restore(saved)
return JsonResponse({"value": station.save().energy})
> Снимок здесь живёт в пределах одного запроса. Для отмены в следующем запросе потребуется сохранить его между вызовами.
=== spring
var saved = station.save();
station.storm();
station.restore(saved);
return ResponseEntity.ok(station.save().energy());
> Если снимок — запись с полем-списком, проверь копирование списка. Одна лишь неизменяемость ссылки не защищает элементы.
```

```work
Сохранения из прошлой версии
Снимок записали на диск, а через месяц вышло обновление, и в классе появилось новое поле. Старое сохранение должно открыться. Поэтому рядом со снимком хранят номер версии и умеют превращать первую версию во вторую. Игроки прощают многое, но не потерянное сохранение.
```

## Что запомнить

- Снимок создаёт и читает только его хозяин.
- Изменяемые части копируют, неизменяемые можно делить.
- Историю снимков ограничивают по размеру.
