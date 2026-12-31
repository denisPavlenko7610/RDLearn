# Условный оператор if/else

До сих пор программа шла по одной дороге. Теперь на ней появятся развилки.

Условия выбирают действие: например, открыть игровую дверь, если найден ключ, или оставить её закрытой.

## Архив Горизонта

Станция ночью греет пустые вагоны и гасит свет на перроне, где работают люди. «Она не выбирает, она просто выполняет», — объясняет Рен. Пора научить её выбирать.

## Если — иначе

```csharp run
int energy = 30;

if (energy >= 50)
{
    Console.WriteLine("NORMAL");
}
else
{
    Console.WriteLine("ECO");
}
```

```text output
ECO
```

В скобках после `if` стоит вопрос из прошлого урока. Ответ `true` запускает первый блок, `false` — блок после `else`. Второй при этом пропускается целиком. Поменяй `energy` на 50 и проверь, что программа свернула на другую дорогу.

Если во втором случае делать ничего не нужно, `else` просто не пишут.

```compare csharp
if (energy >= 50) { Console.WriteLine("NORMAL"); } else { Console.WriteLine("LOW"); }
=== python
if energy >= 50:
    print("NORMAL")
else:
    print("LOW")
> В C# границы веток задают фигурные скобки. Отступы помогают читать код.
=== javascript typescript
if (energy >= 50) { console.log("NORMAL"); } else { console.log("LOW"); }
> Форма та же. В C# условие должно иметь тип `bool`: число само по себе условием не станет.
=== java
if (energy >= 50) { System.out.println("NORMAL"); } else { System.out.println("LOW"); }
> Ветвление записывается так же. Для вывода в консоль используется `Console.WriteLine`.
=== cpp c
if (energy >= 50) { puts("NORMAL"); } else { puts("LOW"); }
> Форма та же. В C# условие должно иметь тип `bool`.
=== php
if ($energy >= 50) { echo "NORMAL"; } else { echo "LOW"; }
> Условие и ветки выглядят знакомо. Перед именем переменной в C# нет знака `$`.
=== go
if energy >= 50 { fmt.Println("NORMAL") } else { fmt.Println("LOW") }
> В C# условие `if` записывают в круглых скобках.
=== kotlin
if (energy >= 50) { println("NORMAL") } else { println("LOW") }
> Форма та же. В C# строки с вызовами заканчиваются точкой с запятой.
=== swift
if energy >= 50 { print("NORMAL") } else { print("LOW") }
> В C# условие `if` записывают в круглых скобках.
=== rust
if energy >= 50 { println!("NORMAL"); } else { println!("LOW"); }
> В C# нужны круглые скобки вокруг условия, а `Console.WriteLine` вызывается как обычный метод.
```

## Один вариант

Иногда действие нужно только при «да», а при «нет» ничего не происходит. Тогда `else` не пишут вовсе.

```csharp run
int battery = 12;

if (battery < 20)
{
    Console.WriteLine("Please charge me");
}
Console.WriteLine("Working...");
```

```text output
Please charge me
Working...
```

Последняя строка стоит **после** блока, поэтому выполнится всегда. Замени 12 на 90: просьба исчезнет, а работа останется.

```predict cs-q-252
Что выведет программа?
---
int visitors = 0;

if (visitors > 0)
{
    Console.WriteLine("Hello!");
}
Console.WriteLine("Door closed");
= Door closed
> Гостей нет, блок пропущен. Строка после него от условия не зависит.
```

```walk
int door = 3;
if (door == 3)
{
    Console.WriteLine("Lab");
}
Console.WriteLine("Done");
---
Вопрос с ответом «да» или «нет»
> 2
Блок: всё между скобками выполнится только при «да»
> 3-5
Эта строка снаружи, она выполнится в любом случае
> 6
```

```quiz cs-q-253
Условие ложно, а `else` нет. Что сделает программа?
- [ ] Выполнит блок один раз
- [x] Пропустит блок и пойдёт дальше
- [ ] Остановится с ошибкой
> `if` без `else` значит: «если да, сделай, а если нет — иди мимо».
```

В блоке может быть сколько угодно команд. Они все вместе либо выполняются, либо нет.

```csharp run
bool night = true;

if (night)
{
    Console.WriteLine("Lights: 30%");
    Console.WriteLine("Doors: locked");
    Console.WriteLine("Volume: low");
}
```

```text output
Lights: 30%
Doors: locked
Volume: low
```

```order
Собери проверку: если воды меньше 10, вывести тревогу.
1. if (water < 10)
2. {
3. Console.WriteLine("ALARM");
4. }
> Условие, открыть блок, действие, закрыть блок.
```

## Скобки и отступы

Фигурные скобки говорят C#, где блок начинается и где кончается. Отступы ему безразличны: их ставят для людей.

```csharp run
int energy = 90;

if (energy < 20)
    Console.WriteLine("Low battery");
    Console.WriteLine("Calling Ren");
```

```text output
Calling Ren
```

Заряд полный, а Рена всё равно вызвали. Без скобок к `if` относится только **одна** строка, хотя отступ обещает две.

```quiz cs-q-254
Какая строка выполнится всегда, если скобок нет?
- [ ] Первая после `if`
- [ ] Обе
- [x] Вторая после `if`
> Без скобок `if` охраняет одну команду. Поэтому скобки пишут всегда, даже вокруг одной строки.
```

```csharp run broken
int energy = 10;

if energy < 20
{
    Console.WriteLine("Low");
}
```

У условия обязательны круглые скобки. Добавь их и запусти.

```csharp run broken
int energy = 10;

if (energy < 20)
{
    Console.WriteLine("Low");
```

Здесь потерялась закрывающая фигурная скобка. Сообщение `} expected` появляется в самом конце файла, потому что C# ждал её до последнего.

```bug
Программа должна вывести тревогу и вызвать помощь только при пожаре. Где ошибка?
---
bool fire = false;
if (fire)
    Console.WriteLine("Fire!");
    Console.WriteLine("Help is coming"); <-
Console.WriteLine("End");
> Скобок нет, поэтому помощь выезжает всегда. Обе строки нужно взять в `{ }`.
```

## Переменная внутри блока

Переменная, созданная внутри скобок, живёт только до закрывающей. Это её **область видимости**.

```csharp run broken
int temperature = 35;

if (temperature > 30)
{
    string message = "Hot";
}
Console.WriteLine(message);
```

За скобкой коробки `message` уже нет. Создай её до `if`, а внутри только положи значение.

```csharp run
int temperature = 35;
string message = "Normal";

if (temperature > 30)
{
    message = "Hot";
}
Console.WriteLine(message);
```

```text output
Hot
```

Заодно появилось значение по умолчанию: если жары нет, останется `Normal`.

```predict cs-q-255
Что выведет программа?
---
int score = 70;
string grade = "C";

if (score > 60)
{
    grade = "B";
}
if (score > 90)
{
    grade = "A";
}
Console.WriteLine(grade);
= B
> Первое условие подошло и поменяло оценку, второе нет.
```

```quiz cs-q-256
Где создать переменную, которая нужна после `if`?
- [x] До `if`
- [ ] Внутри блока
- [ ] В круглых скобках условия
> Внешняя переменная видна внутри блока, а внутренняя снаружи — нет.
```

```fill cs-q-257
Результат нужен после блока. Что написать внутри?
---
string status = "ok";
bool broken = true;
if (broken)
{
    [[status|string status|var status]] = "repair";
}
Console.WriteLine(status);
> Слово типа создало бы вторую переменную с тем же именем. C# такого не разрешит.
```

## Больше двух вариантов

```csharp run
int temperature = 31;

if (temperature > 40)
{
    Console.WriteLine("DANGER");
}
else if (temperature > 30)
{
    Console.WriteLine("WARM");
}
else
{
    Console.WriteLine("OK");
}
```

```text output
WARM
```

Условия проверяются сверху вниз, и срабатывает только первое подходящее. Остальные программа уже не смотрит. Если подходят сразу два условия, поставь первым то, чья команда должна сработать.

```quiz cs-q-023
Что выведет цепочка из примера про температуру при `temperature = 30`?
- [ ] `WARM`
- [x] `OK`
- [ ] Ничего
> 30 не больше 40 и не больше 30, поэтому обе проверки дают `false` и остаётся `else`.
```

```bug
При заряде 10 программа должна вывести `CRITICAL`, а выводит `LOW`. Нажми на строку с ошибкой.
---
int energy = 10;

if (energy < 50) <-
{
    Console.WriteLine("LOW");
}
else if (energy < 20)
{
    Console.WriteLine("CRITICAL");
}
> 10 меньше 50, поэтому срабатывает первая же проверка. Более строгое условие `energy < 20` нужно поставить первым.
```

## Порядок условий

Цепочка похожа на сито: каждое условие ловит своё, остальные получают то, что прошло мимо. Поэтому начинают с самого **строгого**.

```csharp run
int charge = 95;

if (charge >= 90)
{
    Console.WriteLine("full");
}
else if (charge >= 50)
{
    Console.WriteLine("good");
}
else if (charge >= 20)
{
    Console.WriteLine("low");
}
else
{
    Console.WriteLine("empty");
}
```

```text output
full
```

Во втором условии не нужно писать `charge >= 50 && charge < 90`. Всё, что 90 и больше, уже поймала первая ветка.

```predict cs-q-258
Та же цепочка. Что выведет программа?
---
int charge = 50;

if (charge >= 90)
{
    Console.WriteLine("full");
}
else if (charge >= 50)
{
    Console.WriteLine("good");
}
else
{
    Console.WriteLine("low");
}
= good
> Первое не подошло, второе включает границу 50.
```

```quiz cs-q-259
Что будет, если поставить `charge >= 20` первым условием?
- [x] Любой заряд от 20 даст `low`, до остальных веток дело не дойдёт
- [ ] Ничего не изменится
- [ ] Программа не соберётся
> Широкое условие впереди съедает все узкие. C# об этом не предупредит.
```

```order
Расставь условия для скидки: 1000 и больше — 20%, 500 и больше — 10%, иначе ничего.
1. if (sum >= 1000) discount = 20;
2. else if (sum >= 500) discount = 10;
3. else discount = 0;
> Начинаем с самого большого порога.
```

```bug
За 85 баллов должна быть четвёрка, а выходит тройка. Где ошибка?
---
int mark = 2;
if (score >= 60) mark = 3; <-
else if (score >= 80) mark = 4;
else if (score >= 95) mark = 5;
> Условие `score >= 60` стоит первым и забирает всех. Порядок нужен обратный: 95, 80, 60.
```

```pairs
Соедини конструкцию с задачей.
if = сделать или не делать
if и else = одно из двух
if, else if, else = одно из многих
несколько if подряд = каждое решается отдельно
> Главный вопрос: могут ли случиться сразу два варианта? Если да, нужны отдельные `if`.
```

## Отдельные if или цепочка

Два похожих кода ведут себя по-разному. В цепочке сработает не больше одной ветки, а отдельные `if` проверяются все.

```csharp run
int parcels = 120;

if (parcels > 10) Console.WriteLine("need a cart");
if (parcels > 100) Console.WriteLine("need a truck");

if (parcels > 100) Console.WriteLine("truck");
else if (parcels > 10) Console.WriteLine("cart");
```

```text output
need a cart
need a truck
truck
```

```predict cs-q-260
Что выведет программа?
---
int water = 5;

if (water < 50) Console.WriteLine("A");
if (water < 20) Console.WriteLine("B");
else Console.WriteLine("C");
= A
= B
> Первый `if` отдельный и сработал. `else` относится только ко второму, а тот тоже подошёл.
```

```quiz cs-q-261
К какому `if` относится `else`?
- [ ] Ко всем сразу
- [x] К ближайшему перед ним
- [ ] К самому первому
> Поэтому `else` после двух отдельных `if` обслуживает только второй.
```

```quiz cs-q-262
Робот может быть и грязным, и разряженным. Как проверять?
- [ ] Цепочкой `if` и `else if`
- [ ] Одним `if` с `||`
- [x] Двумя отдельными `if`
> В цепочке грязного робота помыли бы, а зарядить забыли.
```

## Если внутри если

Блок может содержать другой `if`. Внутренний вопрос задают, только когда на внешний ответили «да».

```csharp run
bool powerOn = true;
int temperature = 8;

if (powerOn)
{
    if (temperature < 15)
    {
        Console.WriteLine("Heater on");
    }
    else
    {
        Console.WriteLine("Warm enough");
    }
}
else
{
    Console.WriteLine("No power");
}
```

```text output
Heater on
```

```predict cs-q-263
Что выведет программа?
---
bool powerOn = false;
int temperature = 5;

if (powerOn)
{
    if (temperature < 15)
    {
        Console.WriteLine("Heater on");
    }
}
else
{
    Console.WriteLine("No power");
}
= No power
> Питания нет, поэтому про температуру никто не спрашивал.
```

Если у вложенных `if` нет своих `else`, их проще соединить через `&&`.

```csharp
if (powerOn && temperature < 15)
{
    Console.WriteLine("Heater on");
}
```

```quiz cs-q-264
Когда вложенный `if` лучше одного с `&&`?
- [x] Когда на разные «нет» нужны разные ответы
- [ ] Когда условий больше двух
- [ ] Никогда
> «Нет питания» и «и так тепло» — разные сообщения. С `&&` они слились бы.
```

Три уровня вложенности читать уже трудно. Тогда сначала отсекают плохие случаи.

```csharp run
bool powerOn = true;
bool doorOpen = false;
int temperature = 8;

if (!powerOn) Console.WriteLine("No power");
else if (doorOpen) Console.WriteLine("Close the door");
else if (temperature >= 15) Console.WriteLine("Warm enough");
else Console.WriteLine("Heater on");
```

```text output
Heater on
```

Главное действие осталось последним, а все препятствия видны столбиком.

## Тихая ошибка

```csharp run
int energy = 90;

if (energy < 20);
{
    Console.WriteLine("LOW BATTERY");
}
```

```text output
LOW BATTERY
```

Заряд 90, а программа паникует. Виновата точка с запятой после скобок: она закончила `if`, и блок ниже выполняется всегда. Убери её и запусти снова.

```predict cs-q-018
Здесь два отдельных `if`, без `else`. Что выведет программа?
---
int oxygen = 15;

if (oxygen < 50)
{
    Console.WriteLine("LOW");
}
if (oxygen < 20)
{
    Console.WriteLine("ALARM");
}
= LOW
= ALARM
> Без `else` каждый вопрос задаётся сам по себе, и оба ответа здесь `true`.
```

```work
Плохие случаи отсекают первыми
Когда проверок много, код уезжает вправо: `if` в `if` в `if`. Поэтому сначала проверяют то, с чем работать нельзя, сообщают об этом и выходят. Главное действие остаётся внизу без лишних отступов. Приём называют ранним выходом, в методах он встретится постоянно.

Фигурные скобки многие команды требуют даже вокруг одной строки: так не забудут их, когда строк станет две.
```

## Коротко: ? и :

Когда `if` только выбирает одно из двух значений, есть короткая запись: `условие ? если_да : если_нет`. Это **тернарный оператор**.

```csharp run
int energy = 35;
string mode = energy >= 50 ? "NORMAL" : "ECO";
Console.WriteLine(mode);
```

```text output
ECO
```

Читается как вопрос: «Энергии хватает? Тогда NORMAL, а если нет — ECO».

```predict cs-q-265
Что выведет программа?
---
int robots = 1;
Console.WriteLine(robots + (robots == 1 ? " robot" : " robots"));
= 1 robot
> Робот один, поэтому выбрано слово в единственном числе.
```

```fill cs-q-266
Больше из двух чисел. Что поставить?
---
int a = 4;
int b = 9;
int max = a > b [[? a : b|? b : a|: a ? b]];
Console.WriteLine(max);
> После `?` стоит ответ для «да»: если `a` больше, нужна `a`.
```

```quiz cs-q-267
Когда лучше обычный `if`?
- [ ] Когда значения — текст
- [x] Когда нужно не выбрать значение, а выполнить несколько действий
- [ ] Когда условие содержит `&&`
> Тернарный оператор возвращает значение. Вложенные `? :` тоже лучше заменить на `if`: их трудно читать.
```

## Много точных значений: switch

Если одну переменную сравнивают со многими готовыми значениями, цепочка `else if` повторяет её имя раз за разом. Для этого есть `switch`.

```csharp run
string command = "stop";

switch (command)
{
    case "start":
        Console.WriteLine("Engines on");
        break;
    case "stop":
        Console.WriteLine("Engines off");
        break;
    default:
        Console.WriteLine("Unknown command");
        break;
}
```

```text output
Engines off
```

`case` — значение, с которым сравнивают. `break` заканчивает ветку. `default` сработает, если не подошло ничего.

```walk
switch (day)
{
    case 6:
    case 7:
        Console.WriteLine("weekend");
        break;
    default:
        Console.WriteLine("work");
        break;
}
---
Что сравниваем
> 1
Два значения ведут в одну ветку: между ними нет команд
> 3-4
Ветка закончилась
> 6
Все остальные дни
> 7-9
```

```csharp run broken
int level = 1;
switch (level)
{
    case 1:
        Console.WriteLine("low");
    case 2:
        Console.WriteLine("high");
        break;
}
```

В C# нельзя забыть `break`: программа не соберётся. В некоторых языках она молча выполнила бы и следующую ветку.

Есть и короткая форма, **switch-выражение**. Она сразу возвращает значение, а «всё остальное» пишут знаком `_`.

```csharp run
int floor = 2;
string place = floor switch
{
    1 => "Lobby",
    2 => "Workshop",
    3 => "Bridge",
    _ => "Unknown floor",
};
Console.WriteLine(place);
```

```text output
Workshop
```

```predict cs-q-268
Что выведет программа?
---
int bay = 9;
string robot = bay switch
{
    1 => "Bolt",
    2 => "Spark",
    _ => "empty",
};
Console.WriteLine(robot);
= empty
> Девятки в списке нет, поэтому сработал знак `_`.
```

В ветке можно написать и сравнение. Тогда switch-выражение заменяет цепочку порогов.

```csharp run
int charge = 64;
string state = charge switch
{
    >= 90 => "full",
    >= 50 => "good",
    >= 20 => "low",
    _ => "empty",
};
Console.WriteLine(state);
```

```text output
good
```

```pairs
Соедини задачу с инструментом.
одно из двух значений = ? :
точные команды с действиями = switch
значение по таблице = switch-выражение
разные условия с разными переменными = if и else if
> `switch` смотрит на одну переменную. Как только условия про разное, нужен `if`.
```

## Проверь каждую дорогу

У программы с `if` несколько дорог. Она проверена, только если ты прошёл **каждую**. Для этого готовят числа заранее.

```csharp run
int temperature = 41;

if (temperature > 40) Console.WriteLine("DANGER");
else if (temperature > 30) Console.WriteLine("WARM");
else Console.WriteLine("OK");
```

```text output
DANGER
```

Запусти этот код пять раз: с 41, 40, 31, 30 и 0. Перед каждым запуском назови ответ вслух.

```pairs
Соедини число с ответом программы.
41 = DANGER
31 = WARM
30 = OK
> Граница 40 даёт `WARM`, граница 30 — `OK`: оба знака строгие.
```

```quiz cs-q-269
Сколько раз нужно запустить программу с `if`, `else if` и `else`, чтобы пройти все дороги?
- [ ] Один
- [ ] Два
- [x] Хотя бы три
> По разу на ветку. А с границами выйдет пять.
```

```quiz cs-q-270
Пользователь ввёл возраст `-5`. Что делать?
- [ ] Ничего, такого не бывает
- [ ] Считать его взрослым
- [x] Проверить это первым и сказать, что возраст неверный
> Бывает всё. Сначала отсекают невозможные значения, потом работают с обычными.
```

## Станция принимает решения

Соберём ночной режим: он смотрит на людей, температуру и заряд.

```csharp run
int people = 0;
int temperature = 12;
int charge = 35;

string light = people > 0 ? "on" : "off";
string heat = "off";

if (people > 0 && temperature < 18)
{
    heat = "strong";
}
else if (temperature < 5)
{
    heat = "weak";
}

string mode = charge switch
{
    >= 50 => "normal",
    >= 20 => "saving",
    _ => "sleep",
};

Console.WriteLine("Light: " + light);
Console.WriteLine("Heat: " + heat);
Console.WriteLine("Mode: " + mode);
```

```text output
Light: off
Heat: off
Mode: saving
```

Впусти двух человек: `people = 2`. Какие две строки изменятся?

```quiz cs-q-271
Отсек пуст, температура 2 градуса. Какой обогрев включит станция?
- [ ] `off`
- [x] `weak`, чтобы не замёрзли трубы
- [ ] `strong`
> Первое условие требует людей. Второе смотрит только на холод.
```

```bug
Свет должен гореть, когда в отсеке есть люди. Он горит всегда. Где ошибка?
---
int people = 0;
string light = "off";
if (people >= 0) light = "on"; <-
Console.WriteLine(light);
> Ноль тоже не меньше нуля. Нужно `people > 0`.
```

## Что запомнить

- `if` выбирает дорогу по значению `true` или `false`, `else` ловит всё остальное.
- В цепочке `else if` побеждает первое подходящее условие, поэтому начинай с самого строгого.
- Отдельные `if` проверяются все, даже если первый сработал.
- Скобки `{ }` ставь всегда, а точку с запятой после `if (...)` — никогда.
- Переменная из блока снаружи не видна: создавай её до `if`.
- `? :` выбирает одно из двух значений, `switch` — одно из многих.
