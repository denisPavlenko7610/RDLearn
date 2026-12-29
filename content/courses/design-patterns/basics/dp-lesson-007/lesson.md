# Композиция вместо наследования

Ты научишься собирать поведение из частей, а не из подклассов.

## Архив Горизонта

Дрон умел летать, дрон с камерой летал и снимал, грузовой с камерой возил и снимал. Классов становилось больше, чем дронов.

## Взрыв подклассов

Три независимые способности дают восемь сочетаний. Наследованием пришлось бы описать каждое.

```csharp
class Drone;
class CameraDrone : Drone;
class CargoDrone : Drone;
class CameraCargoDrone : CameraDrone; // а грузовой функции уже нет
```

## Собрать из способностей

```csharp run
using System.Collections.Generic;

var drone = new Drone(new List<IAbility> { new Camera(), new Cargo() });
drone.Work();

interface IAbility
{
    string Use();
}

class Camera : IAbility
{
    public string Use() => "снимает";
}

class Cargo : IAbility
{
    public string Use() => "везёт груз";
}

class Drone(List<IAbility> abilities)
{
    public void Work()
    {
        foreach (var ability in abilities)
            Console.WriteLine(ability.Use());
    }
}
```

```text output
снимает
везёт груз
```

Новая способность — новый класс. Сочетания собирают при создании объекта.

```quiz dp-q-071
Что даёт композиция вместо наследования здесь?
- [x] Сочетания без отдельного подкласса на каждое
- [ ] Меньше памяти у всех объектов
- [ ] Запрет на интерфейсы
> Части комбинируются свободно.
```

## Менять во время работы

```csharp run
var drone = new Drone(new Camera());
Console.WriteLine(drone.Work());
drone.Ability = new Cargo();
Console.WriteLine(drone.Work());

interface IAbility
{
    string Use();
}

class Camera : IAbility
{
    public string Use() => "снимает";
}

class Cargo : IAbility
{
    public string Use() => "везёт груз";
}

class Drone(IAbility ability)
{
    public IAbility Ability { get; set; } = ability;
    public string Work() => Ability.Use();
}
```

```text output
снимает
везёт груз
```

Класс объекта не меняется, а поведение меняется. Наследованием такого не сделать.

```text
Drone ◇— IAbility ← Camera, Cargo
Дрон содержит способности, а не является ими
```

```quiz dp-q-072
Когда наследование всё же уместно?
- [x] Когда есть настоящее «является» и общий договор
- [ ] Когда нужно переиспользовать один метод
- [ ] Всегда, когда классы похожи
> Иначе лучше передать объект.
```

## Что запомнить

- Способности комбинируют, а не наследуют.
- Поведение можно заменить во время работы.
- Наследуют ради общего договора.
