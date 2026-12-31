# Свойства

Защити заряд батареи от невозможных значений: пусть свойство проверяет данные до того, как сохранит их.

Свойства помогают проверять данные до сохранения, например удерживать громкость в диапазоне от 0 до 100.

## Архив Горизонта

Батарея доложила о заряде 500% и выбила предохранитель шлюза: кто-то записал число прямо в поле. «Поэтому я и не люблю, когда меняют напрямую», — говорит Кай. На этот раз с ним трудно спорить.

## Поле принимает что угодно

С полем можно записать любое число, даже если такого заряда не бывает:

```csharp run
Battery battery = new Battery();
battery.Charge = 500;

Console.WriteLine(battery.Charge);

class Battery
{
    public int Charge;
}
```

```text output
500
```

## Чего хочется от заряда

Поле — это ящик без замка. А заряд должен соблюдать **правило**: от 0 до 100. Кто будет за этим следить?

```quiz cs-q-436
Проверку можно поставить в каждом месте, где меняют заряд. Чем это плохо?
- [x] Одно место обязательно забудут
- [ ] Проверки замедляют программу
- [ ] Так нельзя по правилам C#
> Правило должно жить там же, где данные, то есть внутри класса.
```

Можно спрятать поле и дать методы: `GetCharge()` и `SetCharge(50)`. Это работает.

```csharp run
Battery battery = new Battery();
battery.SetCharge(500);
Console.WriteLine(battery.GetCharge());

class Battery
{
    private int charge;

    public int GetCharge() => charge;
    public void SetCharge(int value) => charge = Math.Clamp(value, 0, 100);
}
```

```text output
100
```

`Math.Clamp` зажимает число между границами. А слово `private` закрывает поле снаружи.

```csharp run broken
Battery battery = new Battery();
battery.charge = 500;
Console.WriteLine(battery.charge);

class Battery
{
    private int charge;
}
```

Писать `battery.SetCharge(battery.GetCharge() + 10)` неудобно. **Свойство** даёт и защиту, и запись как у поля: `battery.Charge += 10`.

```pairs
Соедини слово с тем, кому оно открывает дверь.
public = всем
private = только самому классу
ничего не написано = тоже только классу
> У полей класса закрыто по умолчанию. Открывать нужно осознанно.
```

## Свойство проверяет новое значение

Снаружи обращение к свойству похоже на поле. Внутри `set` принимает присваиваемое число в слове `value`, проверяет его и сохраняет в закрытое поле:

```csharp run
Battery battery = new Battery();
battery.Charge = 500;

Console.WriteLine(battery.Charge);

class Battery
{
    private int charge;

    public int Charge
    {
        get { return charge; }
        set
        {
            if (value > 100)
            {
                charge = 100;
            }
            else
            {
                charge = value;
            }
        }
    }
}
```

```text output
100
```

`get` отдаёт значение поля, `set` принимает новое. `private` оставляет поле доступным только внутри класса.

```quiz cs-q-115
Внутри `set` свойства `Charge` написали `Charge = value;` вместо `charge = value;`. Что произойдёт?
- [ ] Ничего особенного
- [x] `set` будет вызывать сам себя снова
- [ ] Значение удвоится
> Имя с большой буквы — свойство, поэтому его `set` запускается повторно.
```

## Что происходит при присваивании

Снаружи `battery.Charge = 500` похоже на запись в поле. На самом деле это **вызов** блока `set`, а 500 приходит в слово `value`.

```walk
battery.Charge = 500;
int now = battery.Charge;
set
{
    charge = value > 100 ? 100 : value;
}
get
{
    return charge;
}
---
Присваивание: C# уходит в `set`
> 1, 3
В `value` лежит 500, в поле попадает 100
> 5
Чтение: C# уходит в `get`
> 2, 7
Возвращает то, что в поле
> 9
```

```predict cs-q-437
Что выведет программа?
---
Door door = new Door();
door.Code = "  a7 ";
Console.WriteLine(door.Code);
Console.WriteLine(door.Code.Length);

class Door
{
    private string code = "";

    public string Code
    {
        get => code;
        set => code = value.Trim().ToUpper();
    }
}
= A7
= 2
> `set` почистил текст перед сохранением, и в поле лежит уже `A7`.
```

`battery.Charge += 10` вызывает оба блока: прочитать старое, прибавить, записать новое.

```predict cs-q-438
Что выведет программа?
---
Battery battery = new Battery();
battery.Charge = 95;
battery.Charge += 10;
Console.WriteLine(battery.Charge);

class Battery
{
    private int charge;

    public int Charge
    {
        get => charge;
        set => charge = Math.Clamp(value, 0, 100);
    }
}
= 100
> 95 + 10 = 105, а `set` прижал к 100.
```

```bug
Свойство падает с переполнением стека. Где ошибка?
---
private int charge;
public int Charge
{
    get => Charge; <-
    set => charge = value;
}
> `get` спрашивает сам себя, и так без конца. Нужно поле: `charge`, с маленькой буквы.
```

```order
Собери свойство `Level`, которое не опускается ниже нуля.
1. private int level;
2. public int Level
3. {
4. get => level;
5. set => level = Math.Max(0, value);
6. }
> Поле, заголовок свойства, чтение, запись с проверкой.
```

## Отказать, а не исправить

Молча превратить 500 в 100 — не всегда хорошо: ошибку никто не заметит. Другой путь — отказаться и сообщить.

```csharp run crash
Battery battery = new Battery();
battery.Charge = 500;
Console.WriteLine("saved");

class Battery
{
    private int charge;

    public int Charge
    {
        get => charge;
        set
        {
            if (value < 0 || value > 100)
                throw new ArgumentOutOfRangeException(nameof(value), "Charge must be 0..100");
            charge = value;
        }
    }
}
```

`throw` останавливает работу и сообщает об ошибке. Как такие ошибки ловить, расскажет урок про исключения.

```quiz cs-q-439
Датчик иногда присылает 101 из-за погрешности. Что лучше?
- [ ] Бросить ошибку
- [ ] Записать 101
- [x] Прижать к 100
> Мелкая погрешность — обычное дело. А вот 500 говорит о поломке, и про неё лучше узнать сразу.
```

## Чтение открыто, запись закрыта

Иногда свойство должен менять только сам объект. Здесь внешняя запись не разрешена; запусти пример и проверь сообщение компилятора:

```csharp run broken
Door door = new Door();
door.OpenCount = 100;

Console.WriteLine(door.OpenCount);

class Door
{
    public int OpenCount { get; private set; }

    public void Open()
    {
        OpenCount++;
    }
}
```

```compare csharp
class Sensor { public int Reading { get; private set; } = 12; }
=== python
class Sensor:
    @property
    def reading(self):
        return 12
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== javascript
class Sensor { get reading() { return 12; } }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== typescript
class Sensor { readonly reading = 12; }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== java
class Sensor {
    private int reading = 12;
    public int getReading() { return reading; }
}
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== cpp
class Sensor {
    int reading = 12;
public:
    int getReading() const { return reading; }
};
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== c
struct Sensor { int reading; };
int get_reading(const struct Sensor *sensor) {
    return sensor->reading;
}
> Чтобы скрыть поле от вызывающего кода на C, определение структуры обычно оставляют в файле реализации. В C# можно ограничить запись у самого свойства.
=== php
class Sensor { public private(set) int $reading = 12; }
> PHP 8.4 допускает отдельную видимость записи. В C# она указывается внутри блока свойства.
=== go
type Sensor struct { reading int }
func (s Sensor) Reading() int { return s.reading }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== kotlin
class Sensor {
    var reading = 12
        private set
}
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== swift
class Sensor { private(set) var reading = 12 }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== rust
struct Sensor { reading: i32 }
impl Sensor {
    pub fn reading(&self) -> i32 { self.reading }
}
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
```

```work
Что можно менять после выдачи билета
При создании билета программа задаёт номер через `init`. Позже присвоить другой номер обычной командой уже нельзя. А вот отметка о проходе должна меняться. С `private set` это может сделать метод самого билета после проверки. Турникет может прочитать отметку, но напрямую снять её не сможет.
--- csharp
public string Number { get; init; } = "";
public bool Used { get; private set; }
```

## Короткая запись

Большинству свойств проверка не нужна. Для них есть **автоматическая** форма: поле C# заведёт сам.

```csharp run
Robot robot = new Robot { Name = "A7", Energy = 80 };
Console.WriteLine($"{robot.Name} {robot.Energy} {robot.Zone}");

class Robot
{
    public string Name { get; set; } = "";
    public int Energy { get; set; }
    public string Zone { get; set; } = "east";
}
```

```text output
A7 80 east
```

После `=` стоит начальное значение, как у поля.

```quiz cs-q-440
Если проверки нет, зачем `{ get; set; }`, а не просто поле?
- [x] Проверку можно добавить потом, и код снаружи не изменится
- [ ] Поле нельзя сделать открытым
- [ ] Свойство быстрее
> Поэтому в C# данные наружу всегда отдают свойствами. К тому же многие библиотеки видят только их.
```

С C# 14 проверку можно добавить, не заводя поле руками: слово `field` — это спрятанное поле свойства.

```csharp run
Battery battery = new Battery();
battery.Charge = 140;
Console.WriteLine(battery.Charge);

class Battery
{
    public int Charge
    {
        get;
        set => field = Math.Clamp(value, 0, 100);
    }
}
```

```text output
100
```

```pairs
Соедини запись свойства с её смыслом.
{ get; set; } = читают и меняют все
{ get; private set; } = читают все, меняет сам класс
{ get; init; } = задают один раз, при создании
{ get; } = задаёт только конструктор
> Чем меньше открыто, тем меньше мест, где данные могут испортить.
```

## Задать один раз

Слово `init` разрешает записать значение только при создании объекта. Потом оно не меняется.

```csharp run
Robot robot = new Robot { Serial = "0041" };
Console.WriteLine(robot.Serial);

class Robot
{
    public string Serial { get; init; } = "";
}
```

```text output
0041
```

```csharp run broken
Robot robot = new Robot { Serial = "0041" };
robot.Serial = "9999";
Console.WriteLine(robot.Serial);

class Robot
{
    public string Serial { get; init; } = "";
}
```

А слово `required` заставляет указать свойство при создании: забыть не получится.

```csharp run broken
Robot robot = new Robot();
Console.WriteLine(robot.Name);

class Robot
{
    public required string Name { get; init; }
}
```

```quiz cs-q-441
Какие данные стоит сделать `init`?
- [ ] Заряд робота
- [x] Те, что не меняются всю жизнь объекта: номер, дата создания
- [ ] Все
> Заряд меняется каждый час. А номер — никогда.
```

## Свойство, которое считает

Свойство не обязано что-то хранить. Оно может **вычислять** ответ при каждом чтении.

```csharp run
Battery battery = new Battery { Charge = 15, Capacity = 60 };
Console.WriteLine(battery.Percent);
Console.WriteLine(battery.IsLow);
battery.Charge = 45;
Console.WriteLine(battery.Percent);
Console.WriteLine(battery.IsLow);

class Battery
{
    public int Charge { get; set; }
    public int Capacity { get; set; }
    public int Percent => Charge * 100 / Capacity;
    public bool IsLow => Percent < 30;
}
```

```text output
25
True
75
False
```

Поменяли заряд, и проценты сами стали новыми. Хранить их отдельно было бы опасно: забудешь обновить — и числа разойдутся.

```predict cs-q-442
Что выведет программа?
---
Room room = new Room { Width = 3, Length = 4 };
int before = room.Area;
room.Width = 5;
Console.WriteLine(before);
Console.WriteLine(room.Area);

class Room
{
    public int Width { get; set; }
    public int Length { get; set; }
    public int Area => Width * Length;
}
= 12
= 20
> В `before` лежит число, посчитанное раньше. `Area` считает заново: 5 * 4.
```

```csharp run broken
Room room = new Room { Width = 3 };
room.Area = 100;

class Room
{
    public int Width { get; set; }
    public int Area => Width * Width;
}
```

Записать в вычисляемое свойство нельзя: хранить ему негде.

```quiz cs-q-443
Свойство или метод? Нужно узнать возраст робота по дате выпуска.
- [x] Свойство `Age`: быстрый расчёт, похож на данные
- [ ] Метод `Age(int year)`
- [ ] Поле `Age`
> Свойство — для того, что робот **имеет**. Метод — для того, что он **делает**, или если работа долгая.
```

```fill cs-q-444
Имя для пропуска собирают из двух частей. Что вставить?
---
Person p = new Person { First = "Mira", Last = "Sol" };
Console.WriteLine(p.Full);

class Person
{
    public string First { get; set; } = "";
    public string Last { get; set; } = "";
    public string Full [[=>|=|{ get; }]] $"{First} {Last}";
}
> Стрелка значит «вычисляй при каждом чтении». Знак `=` посчитал бы один раз, при создании, и C# этого здесь не разрешит.
```

## Батарея под защитой

Соберём батарею, которую нельзя сломать снаружи: заряд читают все, а меняют только её методы.

```csharp run
Battery battery = new Battery { Serial = "BX-7" };
battery.Load(70);
battery.Load(50);
Console.WriteLine($"{battery.Serial}: {battery.Charge}%, lost {battery.Wasted}");

Console.WriteLine(battery.TryDrain(30));
Console.WriteLine(battery.TryDrain(80));
Console.WriteLine($"{battery.Charge}%, low: {battery.IsLow}");

class Battery
{
    public required string Serial { get; init; }
    public int Charge { get; private set; }
    public int Wasted { get; private set; }
    public bool IsLow => Charge < 20;

    public void Load(int amount)
    {
        int total = Charge + amount;
        Charge = Math.Min(100, total);
        Wasted += total - Charge;
    }

    public bool TryDrain(int amount)
    {
        if (amount > Charge) return false;
        Charge -= amount;
        return true;
    }
}
```

```text output
BX-7: 100%, lost 20
True
False
70%, low: False
```

```quiz cs-q-445
Сколько есть способов снаружи сделать заряд равным 500?
- [ ] Один, через `Load`
- [ ] Один, через `Charge = 500`
- [x] Ни одного
> `Load` ограничен сотней, а запись в `Charge` закрыта. Это и есть **инкапсуляция**: данные под охраной своих правил.
```

```pairs
Соедини угрозу с защитой.
записали 500 = private set
поменяли номер = init
забыли указать номер = required
проценты устарели = вычисляемое свойство
> Каждое слово закрывает свою дыру. Ставь те, что нужны, а не все подряд.
```

## Что запомнить

- Свойство снаружи похоже на поле, а внутри это `get` и `set`. Новое значение приходит в `value`.
- `set` может проверить значение, поправить его или отказаться.
- Проверка не нужна — пиши коротко: `{ get; set; }`.
- `private set` оставляет запись классу, `init` разрешает её только при создании, `required` не даёт забыть.
- `Percent => Charge * 100 / Capacity` считает заново при каждом чтении.
