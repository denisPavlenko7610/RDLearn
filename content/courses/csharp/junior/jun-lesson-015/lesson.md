# Наследование: virtual и override

Курьер и ремонтник — роботы: у обоих есть имя и заряд, но работают они по-разному. Общее описывают в одном классе, различия — в наследниках.

## Архив Горизонта

Рен скопировал класс робота четыре раза и немного поменял каждый. Потом нашёл ошибку в зарядке. Исправлять придётся во всех четырёх.

## Общее — в базовом классе

```csharp run
Courier courier = new Courier("A7");
courier.Charge();
courier.Deliver();

class Robot
{
    public string Name { get; }
    public Robot(string name) { Name = name; }
    public void Charge() => Console.WriteLine($"{Name}: charging");
}

class Courier : Robot
{
    public Courier(string name) : base(name) { }
    public void Deliver() => Console.WriteLine($"{Name}: delivering");
}
```

```text output
A7: charging
A7: delivering
```

`Courier : Robot` означает «курьер — это робот». Он получает `Name` и `Charge` от базового класса. `base(name)` передаёт имя в конструктор `Robot`.

## Своя версия метода

`virtual` разрешает наследникам менять метод, `override` меняет его.

```csharp run
Robot[] robots = { new Robot(), new Mechanic(), new Guard() };

foreach (Robot robot in robots)
{
    Console.WriteLine(robot.Work());
}

class Robot
{
    public virtual string Work() => "waiting";
}

class Mechanic : Robot
{
    public override string Work() => "repairing";
}

class Guard : Robot
{
    public override string Work() => "patrolling, then " + base.Work();
}
```

```text output
waiting
repairing
patrolling, then waiting
```

Переменная имеет тип `Robot`, но работает метод настоящего объекта. Это полиморфизм. `base.Work()` вызывает версию базового класса.

```quiz csj-q-029
Метод в базовом классе не помечен `virtual`. Что даст `override` в наследнике?
- [ ] Метод заменится
- [x] Код не соберётся
- [ ] Вызовутся оба метода
> Базовый класс сам решает, что разрешено менять.
```

```predict csj-q-030
Что выведет программа?
---
Lamp lamp = new StreetLamp();
Console.WriteLine(lamp.Power());

class Lamp
{
    public virtual int Power() => 10;
}

class StreetLamp : Lamp
{
    public override int Power() => base.Power() * 5;
}
= 50
> Объект — `StreetLamp`, поэтому работает его метод, а он берёт 10 у базового.
```

## Когда наследование не нужно

Наследник должен быть разновидностью базового класса. Робот *имеет* батарею, но не *является* батареей: в этом случае батарею хранят в поле.

## Что запомнить

- `class Courier : Robot` получает всё открытое из `Robot`.
- `virtual` разрешает замену, `override` заменяет, `base` обращается к исходной версии.
- Наследование — для «является», поле — для «имеет».
