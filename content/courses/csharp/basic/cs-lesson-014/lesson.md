# Классы и объекты

Собери имя и заряд робота в одну карточку, чтобы данные нескольких роботов не перемешивались.

Классы описывают сущности приложения: игрока, заказ или робота с собственными данными.

## Архив Горизонта

Дельта дома и привезла данные трёх роботов с Восточной линии. Они лежат в девяти переменных, и в ремонт уже уехал робот с чужим зарядом. Каждому нужна своя карточка.

## Разминка

```quiz cs-q-030
В массиве 5 элементов. Какой индекс у последнего?
- [ ] `5`
- [x] `4`
- [ ] `6`
> Индексы начинаются с нуля, поэтому последний равен длине массива минус один.
```

```quiz cs-q-031
Что произойдёт при чтении `stock["missing"]`, если такого ключа нет в словаре?
- [ ] Вернётся `0`
- [ ] Вернётся пустая строка
- [x] Программа упадёт
> Индексатор словаря выбрасывает `KeyNotFoundException`, если ключ отсутствует.
```

```quiz cs-q-032
Выполнятся ли строки метода после `return`?
- [ ] Да
- [x] Нет
- [ ] Только `Console.WriteLine`
> `return` завершает метод, поэтому последующие строки не выполняются.
```

## Вместо разрозненных переменных

У каждого робота есть имя и заряд. Класс `Robot` описывает общую форму карточки, а `new` создаёт отдельные объекты:

```csharp run
Robot scout = new Robot();
scout.Name = "A7";
scout.Energy = 80;

Robot miner = new Robot();
miner.Name = "B2";
miner.Energy = 35;

Console.WriteLine($"{scout.Name}: {scout.Energy}");
Console.WriteLine($"{miner.Name}: {miner.Energy}");

class Robot
{
    public string Name = "";
    public int Energy;
}
```

```text output
A7: 80
B2: 35
```

Поля `Name` и `Energy` хранят данные объекта. У каждого вызова `new Robot()` — своя карточка и свои значения.

```quiz cs-q-114
Выполнили `Robot a = new Robot(); Robot b = a; b.Energy = 5;`. Чему равно `a.Energy`?
- [ ] `0`
- [x] `5`
- [ ] ошибка
> `new` создал одного робота, а `a` и `b` стали двумя именами для него.
```

## Чертёж и детали

**Класс** — это чертёж: какие данные есть у робота. **Объект** — деталь, сделанная по чертежу. Чертёж один, деталей сколько угодно.

```diagram
Robot <class> | чертёж
    Name: string
    Energy: int

scout <data> | A7, 80
miner <data> | B2, 35

---
Robot ..> scout: new
Robot ..> miner: new
> Поменяешь заряд у `scout`, у `miner` ничего не изменится.
```

```pairs
Соедини слово с примером.
класс = Robot
объект = scout
поле = Energy
создание = new Robot()
> Объект ещё называют **экземпляром** класса. Это одно и то же.
```

```predict cs-q-420
Что выведет программа?
---
Lamp a = new Lamp();
Lamp b = new Lamp();
a.Power = 60;
Console.WriteLine(a.Power);
Console.WriteLine(b.Power);

class Lamp
{
    public int Power;
}
= 60
= 0
> У каждого объекта своё поле. У второй лампы осталось начальное значение, ноль.
```

В одном файле классы пишут **после** основных команд. Наоборот C# не разрешит.

```csharp run broken
class Lamp
{
    public int Power;
}

Lamp a = new Lamp();
Console.WriteLine(a.Power);
```

Перенеси класс вниз, под команды. В больших проектах у каждого класса свой файл, и такого вопроса не возникает.

```quiz cs-q-421
Чем класс `Robot` удобнее двух массивов `names` и `energy`?
- [x] Имя и заряд одного робота лежат вместе и не могут разъехаться
- [ ] Он занимает меньше места
- [ ] С массивами нельзя работать в цикле
> Вспомни мастерскую Рена: из двух списков приходилось убирать по одному номеру.
```

```csharp run broken
Robot scout = new Robot();
scout.Speed = 5;
Console.WriteLine(scout.Speed);

class Robot
{
    public string Name = "";
    public int Energy;
}
```

Поля, которого нет в чертеже, у объекта не будет. Добавь `public int Speed;` в класс.

## Начальные значения

Поле можно заполнить сразу в классе. Такое значение получит каждый новый объект.

```csharp run
Robot robot = new Robot();
Console.WriteLine($"{robot.Name}, {robot.Energy}, {robot.Ready}");

class Robot
{
    public string Name = "unnamed";
    public int Energy = 100;
    public bool Ready;
}
```

```text output
unnamed, 100, False
```

Без значения поле получает ноль, `false` или `null`. Для текста лучше сразу писать `""`, чтобы не наткнуться на `null`.

Заполнить объект при создании можно в фигурных скобках. Это **инициализатор**.

```csharp run
Robot scout = new Robot { Name = "A7", Energy = 80 };
Robot spare = new() { Name = "C3" };

Console.WriteLine($"{scout.Name} {scout.Energy}");
Console.WriteLine($"{spare.Name} {spare.Energy}");

class Robot
{
    public string Name = "";
    public int Energy = 100;
}
```

```text output
A7 80
C3 100
```

```predict cs-q-422
Что выведет программа?
---
Box box = new Box { Weight = 7 };
Console.WriteLine(box.Weight + box.Count);

class Box
{
    public int Weight = 1;
    public int Count = 2;
}
= 9
> `Weight` заменили семёркой, `Count` остался начальным.
```

```fill cs-q-423
Создаём робота сразу с именем. Что вставить?
---
Robot r = new Robot [[{ Name = "Nova" }|( Name = "Nova" )|{ "Nova" }]];
Console.WriteLine(r.Name);

class Robot
{
    public string Name = "";
}
> Инициализатор пишут в фигурных скобках и называют поле по имени. Круглые скобки нужны конструктору, о нём будет отдельный урок.
```

```order
Собери класс с двумя полями.
1. class Door
2. {
3. public string Code = "";
4. public bool Open;
5. }
> Слово `class`, имя, скобка, поля, скобка.
```

## Объект работает со своими данными

Добавь в класс метод. Он меняет поле именно того робота, у которого вызван:

```csharp run
Robot scout = new Robot();
scout.Energy = 80;
scout.Work(3);

Console.WriteLine(scout.Energy);

class Robot
{
    public int Energy;

    public void Work(int hours)
    {
        Energy -= hours * 10;
    }
}
```

```text output
50
```

Слово `public` разрешает обратиться к полю или методу из основного кода программы.

## Метод внутри класса

Метод класса видит поля **своего** объекта без всяких параметров. Чьего? Того, кто стоит перед точкой.

```csharp run
Robot a = new Robot { Name = "A7", Energy = 80 };
Robot b = new Robot { Name = "B2", Energy = 80 };
a.Work(3);
b.Work(1);
a.Report();
b.Report();

class Robot
{
    public string Name = "";
    public int Energy;

    public void Work(int hours) => Energy -= hours * 10;
    public void Report() => Console.WriteLine($"{Name}: {Energy}");
}
```

```text output
A7: 50
B2: 70
```

```walk
Robot a = new Robot { Energy = 80 };
a.Work(3);
class Robot
{
    public int Energy;
    public void Work(int hours)
    {
        Energy -= hours * 10;
    }
}
---
Вызвали у объекта `a`
> 2
В `hours` пришло 3
> 6
`Energy` здесь — это заряд объекта `a`. Стало 50
> 8
```

```predict cs-q-424
Что выведет программа?
---
Counter one = new Counter();
Counter two = new Counter();
one.Click();
one.Click();
two.Click();
Console.WriteLine(one.Count);
Console.WriteLine(two.Count);

class Counter
{
    public int Count;
    public void Click() => Count++;
}
= 2
= 1
> Каждый объект считает свои нажатия.
```

Метод может и отвечать. Тогда вопрос к объекту читается почти как предложение.

```csharp run
Robot robot = new Robot { Energy = 25 };

if (robot.CanWork(2)) Console.WriteLine("go");
if (!robot.CanWork(3)) Console.WriteLine("too long");

class Robot
{
    public int Energy;
    public bool CanWork(int hours) => Energy >= hours * 10;
}
```

```text output
go
too long
```

```quiz cs-q-425
Где лучше держать правило «час работы стоит 10»?
- [x] Внутри класса `Robot`
- [ ] В каждом месте, где робот работает
- [ ] В имени переменной
> Изменится правило — исправишь одну строку. В этом главная польза классов.
```

```bug
Заряд не должен уходить ниже нуля, а уходит. Где исправить?
---
class Robot
{
    public int Energy = 15;
    public void Work(int hours)
    {
        Energy -= hours * 10; <-
    }
}
> Перед вычитанием нужна проверка: `if (Energy < hours * 10) return;`. Или `Energy = Math.Max(0, Energy - hours * 10);`.
```

```order
Собери метод, который заряжает робота, но не выше 100.
1. public void Charge(int amount)
2. {
3. Energy += amount;
4. if (Energy > 100) Energy = 100;
5. }
> Сначала прибавить, потом проверить границу.
```

## Слово this

Внутри метода есть слово **this** — «я сам», тот объект, у которого вызвали метод. Обычно его не пишут, но иногда без него не обойтись.

```csharp run
Robot robot = new Robot();
robot.Rename("Nova");
Console.WriteLine(robot.Name);

class Robot
{
    public string Name = "old";

    public void Rename(string Name)
    {
        this.Name = Name;
    }
}
```

```text output
Nova
```

Параметр и поле зовут одинаково. `Name` — параметр, он ближе, а `this.Name` — поле.

```predict cs-q-426
Уберём `this`. Что выведет программа?
---
Robot robot = new Robot();
robot.Rename("Nova");
Console.WriteLine(robot.Label);

class Robot
{
    public string Label = "old";

    public void Rename(string label)
    {
        label = "new " + label;
    }
}
= old
> Метод поменял только свой параметр. Поле `Label` никто не тронул.
```

```quiz cs-q-427
Как проще всего избежать путаницы с `this`?
- [ ] Всегда писать `this` перед каждым словом
- [x] Называть параметр с маленькой буквы, а поле с большой
- [ ] Не использовать параметры
> `Name = name;` читается ясно, и `this` не нужен.
```

## Если поле недоступно

Запусти пример: код снаружи класса обращается к полю, которое не объявлено как `public`.

```csharp run broken
Robot scout = new Robot();
scout.Energy = 80;

Console.WriteLine(scout.Energy);

class Robot
{
    int Energy;
}
```

```compare csharp
class Sensor { public int Reading = 12; }
=== python
class Sensor:
    def __init__(self):
        self.reading = 12
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== javascript
class Sensor { reading = 12; }
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== typescript
class Sensor { reading: number = 12; }
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== java
class Sensor { public int reading = 12; }
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== cpp
class Sensor { public: int reading = 12; };
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== c
struct Sensor { int reading; };
struct Sensor sensor = {12};
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== php
class Sensor { public int $reading = 12; }
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== go
type Sensor struct { Reading int }
sensor := Sensor{Reading: 12}
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== kotlin
class Sensor { var reading: Int = 12 }
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== swift
class Sensor { var reading: Int = 12 }
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
=== rust
struct Sensor { reading: i32 }
let sensor = Sensor { reading: 12 };
> В C# поле объявляется с типом. Значение `12` получает каждый новый экземпляр, а `public` открывает доступ снаружи.
```

```work
Кто может менять остаток
Приложение склада и сайт магазина показывают остаток одного товара. Если оба напрямую меняют поле `Quantity`, каждому придётся проверять, хватает ли товара. Команда может закрыть поле с помощью `private` и разрешить списание только через метод `TryReserve`. В нём класс проверяет количество и сообщает, удалось ли сохранить бронь.
+ правило списания можно проверить в одном месте
- для возврата товара понадобится отдельная операция
```

## Переменная хранит адрес

Объект, как и массив, живёт отдельно, а в переменной лежит его адрес. Присваивание копирует адрес, а не робота.

```csharp run
Robot a = new Robot { Energy = 80 };
Robot b = a;
b.Energy = 5;
Console.WriteLine(a.Energy);

Robot c = new Robot { Energy = a.Energy };
c.Energy = 99;
Console.WriteLine(a.Energy);

class Robot
{
    public int Energy;
}
```

```text output
5
5
```

`a` и `b` — две таблички на одной двери. А `c` — новая дверь: её создал `new`.

```predict cs-q-428
Что выведет программа?
---
Robot a = new Robot();
Robot b = new Robot();
Robot c = b;
c.Energy = 7;
Console.WriteLine($"{a.Energy} {b.Energy} {c.Energy}");

class Robot
{
    public int Energy = 1;
}
= 1 7 7
> Объектов два: слов `new` тоже два. `b` и `c` смотрят на один.
```

```quiz cs-q-429
Сколько роботов создано, если в программе три переменные `Robot` и одно слово `new`?
- [ ] Три
- [ ] Ни одного
- [x] Один
> Считай `new`, а не переменные.
```

Метод тоже получает адрес. Поэтому он может изменить чужой объект, и это обычное дело.

```csharp run
Robot scout = new Robot { Energy = 20 };
Recharge(scout);
Console.WriteLine(scout.Energy);

void Recharge(Robot robot) => robot.Energy = 100;

class Robot
{
    public int Energy;
}
```

```text output
100
```

Переменная может не указывать ни на кого: `null`. Обращение к полю тогда заканчивается ошибкой.

```csharp run crash
Robot? robot = null;
Console.WriteLine(robot!.Energy);

class Robot
{
    public int Energy;
}
```

```quiz cs-q-430
Два робота с одинаковыми именем и зарядом сравнили: `a == b`. Что выйдет?
- [ ] `True`, данные же совпадают
- [ ] Ошибка
- [x] `False`, если это два разных объекта
> По умолчанию сравниваются адреса. Как сравнивать содержимое, расскажет следующий уровень.
```

## Список объектов

Теперь команда роботов — это один список. Ни параллельных массивов, ни номеров.

```csharp run
using System.Collections.Generic;

List<Robot> team =
[
    new Robot { Name = "A7", Energy = 80 },
    new Robot { Name = "B2", Energy = 35 },
    new Robot { Name = "C3", Energy = 10 },
];

foreach (Robot robot in team)
{
    if (robot.Energy < 40) Console.WriteLine($"{robot.Name} needs charging");
}

Robot best = team[0];
foreach (Robot robot in team)
{
    if (robot.Energy > best.Energy) best = robot;
}
Console.WriteLine($"best: {best.Name}");

class Robot
{
    public string Name = "";
    public int Energy;
}
```

```text output
B2 needs charging
C3 needs charging
best: A7
```

```predict cs-q-431
Что выведет программа?
---
using System.Collections.Generic;

List<Robot> team = [new Robot { Energy = 10 }, new Robot { Energy = 20 }];
foreach (Robot r in team) r.Energy += 5;
Console.WriteLine(team[0].Energy + team[1].Energy);

class Robot
{
    public int Energy;
}
= 40
> Менять **поля** объектов в `foreach` можно: сам список при этом не меняется. 15 + 25.
```

```quiz cs-q-432
Как найти робота по имени за один шаг?
- [ ] Отсортировать список
- [ ] Никак
- [x] `Dictionary<string, Robot>`, где ключ — имя
> Значением словаря может быть любой объект.
```

```order
Собери подсчёт общего заряда команды.
1. int total = 0;
2. foreach (Robot robot in team)
3. {
4. total += robot.Energy;
5. }
6. Console.WriteLine(total);
> Копилка та же, что с числами. Только берём поле объекта.
```

## Объект внутри объекта

Полем может быть другой объект. Робот **состоит** из батареи, станция — из роботов.

```csharp run
Robot robot = new Robot { Name = "A7" };
robot.Battery.Charge = 60;
robot.Battery.Drain(25);
Console.WriteLine($"{robot.Name}: {robot.Battery.Charge}");

class Battery
{
    public int Charge = 100;
    public void Drain(int amount) => Charge -= amount;
}

class Robot
{
    public string Name = "";
    public Battery Battery = new Battery();
}
```

```text output
A7: 35
```

Точек стало две: `robot.Battery.Charge` читается как «заряд батареи робота».

```bug
Программа падает с `NullReferenceException`. В какой строке причина?
---
class Robot
{
    public string Name = "";
    public Battery Battery = null!; <-
}
> Батарею никто не создал. Нужно `new Battery()`.
```

```quiz cs-q-433
Зачем заряд вынесли в отдельный класс `Battery`?
- [ ] Чтобы стало больше файлов
- [ ] Класс не может иметь больше одного поля
- [x] Батарея есть не только у робота, а её правила одинаковы
> Маленькие классы собирают в большие, как детали. Это называют **композицией**.
```

## Общее для всех: static

Поле со словом **static** принадлежит не объекту, а самому классу. Оно одно на всех.

```csharp run
Robot a = new Robot();
Robot b = new Robot();
a.Start();
b.Start();
b.Start();
Console.WriteLine($"{a.Starts} {b.Starts}");
Console.WriteLine(Robot.TotalStarts);

class Robot
{
    public static int TotalStarts;
    public int Starts;

    public void Start()
    {
        Starts++;
        TotalStarts++;
    }
}
```

```text output
1 2
3
```

К статическому обращаются через имя класса. `Math.Max` и `Console.WriteLine` устроены так же: объекта «консоль» ты никогда не создавал.

```pairs
Соедини обращение с его видом.
robot.Energy = поле объекта
Robot.TotalStarts = поле класса
Math.PI = готовое поле класса
robot.Start() = метод объекта
> Слева от точки объект или класс? С большой буквы начинается класс.
```

```quiz cs-q-434
Чем опасны статические поля?
- [ ] Их нельзя читать
- [x] Их может изменить кто угодно, и трудно понять, кто это сделал
- [ ] Они медленные
> Константы и счётчики — нормально. Заряд роботов туда не кладут.
```

## Три робота Восточной линии

Девять переменных превратились в три объекта. Каждый сам знает, хватит ли ему заряда на дорогу.

```csharp run
using System.Collections.Generic;

List<Robot> east =
[
    new Robot { Name = "Pip", Energy = 45, Distance = 3 },
    new Robot { Name = "Moss", Energy = 20, Distance = 4 },
    new Robot { Name = "Juno", Energy = 90, Distance = 8 },
];

foreach (Robot robot in east)
{
    robot.GoHome();
}

class Robot
{
    public string Name = "";
    public int Energy;
    public int Distance;

    public int Need() => Distance * 10;
    public bool CanReturn() => Energy >= Need();

    public void GoHome()
    {
        if (!CanReturn())
        {
            Console.WriteLine($"{Name} is stuck, missing {Need() - Energy}");
            return;
        }
        Energy -= Need();
        Console.WriteLine($"{Name} is home with {Energy}");
    }
}
```

```text output
Pip is home with 15
Moss is stuck, missing 20
Juno is home with 10
```

```quiz cs-q-435
Что поменять, если дорога подорожает до 12 за километр?
- [ ] Заряд каждого робота
- [ ] Все три метода
- [x] Одну строку в методе `Need`
> `CanReturn` и `GoHome` спрашивают `Need`, а не считают сами.
```

## Что запомнить

- Класс — чертёж, объект — деталь по нему. Каждый `new` создаёт новую.
- Поле хранит данные одного объекта, метод работает с данными того, кто стоит перед точкой.
- `new Robot { Name = "A7" }` заполняет поля при создании.
- В переменной лежит адрес: `b = a` не создаёт второго робота.
- Объекты складывают в списки и внутрь других объектов.
- `static` — одно на весь класс, обращаются через его имя.
