# Facade

Ты научишься давать простой вход в несколько подсистем.

## Архив Горизонта

Чтобы запустить станцию, код в трёх местах вызывал свет, воздух и связь в нужном порядке, и в одном порядок перепутали.

## Порядок в одном месте

```csharp run
var station = new StationFacade(new Power(), new Air(), new Radio());
foreach (var line in station.Start())
    Console.WriteLine(line);

class Power
{
    public string On() => "свет включён";
}

class Air
{
    public string On() => "воздух подан";
}

class Radio
{
    public string On() => "связь есть";
}

class StationFacade(Power power, Air air, Radio radio)
{
    public string[] Start() => new[] { power.On(), air.On(), radio.On() };
}
```

```text output
свет включён
воздух подан
связь есть
```

Клиент вызывает один метод, а подсистемы остаются доступными для особых случаев.

## Ошибки не прячут

```csharp run
var facade = new Launcher(new Disk());
try
{
    facade.Start();
}
catch (InvalidOperationException error)
{
    Console.WriteLine($"запуск отменён: {error.Message}");
}

class Disk
{
    public void Mount() => throw new InvalidOperationException("диск не найден");
}

class Launcher(Disk disk)
{
    public void Start() => disk.Mount();
}
```

```text output
запуск отменён: диск не найден
```

Фасад не должен глотать ошибку и докладывать об успехе.

```quiz dp-q-181
Что даёт фасад?
- [x] Простой вход в несколько подсистем
- [ ] Один экземпляр на всю программу
- [ ] Замену интерфейса чужой библиотеки на свой
> Последнее — задача адаптера.
```

```text
Клиент → StationFacade → Power, Air, Radio
```

## Компромисс

Фасад легко превращается в «бог-объект», если складывать в него бизнес-правила. Он только координирует.

```quiz dp-q-182
Подсистема бросила исключение. Что делает хороший фасад?
- [x] Не скрывает его
- [ ] Возвращает успех
- [ ] Повторяет бесконечно
> Клиент должен узнать о сбое.
```

## Что запомнить

- Один метод вместо цепочки вызовов.
- Ошибки проходят наружу.
- Бизнес-правил в фасаде нет.
