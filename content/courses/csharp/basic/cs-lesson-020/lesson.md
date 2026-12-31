# Итоговый проект: консольное приложение

Собери склад, робота и команды в одном пульте, который отвечает на запросы и не теряет детали из-за ошибки в порядке действий.

Проверка команд помогает приложению безопасно менять данные и отклонять неизвестные действия.

## Архив Горизонта

Все перроны и шлюзы ожили, но ими некому управлять. Нужен пульт, который соберёт вместе всё, что ты уже умеешь. Проверять его будет сам Кай.

## Команда приходит одной строкой

Пульт получает, например, `add bolt 5`. Метод `Split` делит строку по пробелам, чтобы отдельно прочитать действие, название детали и количество:

```csharp run
string command = "add bolt 5";
string[] words = command.Split(' ');

Console.WriteLine(words[0]);
Console.WriteLine(words[1]);
Console.WriteLine(int.Parse(words[2]) + 1);
```

```text output
add
bolt
6
```

Пульт действует по схеме: команда → `Execute` → склад или робот → ответ. После команды `add bolt 5` склад хранит пять болтов, а пульт подтверждает действие.

## Из каких частей состоит пульт

Проект страшно начинать, пока он один большой комок. Раздели его на части и дай каждой **одну** заботу.

```diagram
Panel <class> | команды и ответы
    Execute(command): string

Warehouse <class> | остатки
    Add, Take, Count

Courier <class> | заряд и доставка
    Deliver(part, amount): bool

---
Panel -> Warehouse: положи, выдай
Panel -> Courier: отвези
Courier -> Warehouse: дай деталь
> Склад ничего не знает о командах, а пульт — о том, как хранятся детали.
```

```pairs
Соедини вопрос с той частью, которая на него отвечает.
сколько болтов осталось? = склад
хватит ли заряда на дорогу? = курьер
что значит слово take? = пульт
> Если на вопрос отвечают две части, забота поделена неверно.
```

```quiz cs-q-499
Где проверять, что деталей хватает?
- [ ] Нигде
- [x] Внутри склада, в методе `Take`
- [ ] В пульте перед каждым вызовом
> Склад сам охраняет своё правило. Тогда никакая команда не уведёт остаток в минус.
```

## Шаг первый: склад

Начни с самой простой и самой нужной части. Запиши, что она обещает, а потом выполни.

```csharp run
using System.Collections.Generic;

Warehouse warehouse = new Warehouse();
warehouse.Add("bolt", 5);
Console.WriteLine(warehouse.Take("bolt", 3));
Console.WriteLine(warehouse.Take("bolt", 3));
Console.WriteLine(warehouse.Take("nut", 1));
Console.WriteLine(warehouse.Count("bolt"));

class Warehouse
{
    private Dictionary<string, int> stock = new();

    public int Count(string part) => stock.GetValueOrDefault(part);

    public void Add(string part, int amount) => stock[part] = Count(part) + amount;

    public bool Take(string part, int amount)
    {
        if (Count(part) < amount) return false;
        stock[part] -= amount;
        return true;
    }
}
```

```text output
True
False
False
2
```

Четыре строки сверху — это уже проверка: обычный случай, нехватка, неизвестная деталь и итоговый остаток.

```quiz cs-q-500
Почему словарь `stock` закрыт словом `private`?
- [ ] Чтобы его не было видно в отчёте
- [x] Иначе остаток можно изменить в обход проверок
- [ ] Словари нельзя делать открытыми
> Все изменения идут через `Add` и `Take`, и правила работают всегда.
```

```predict cs-q-501
Что выведет программа?
---
using System.Collections.Generic;

Dictionary<string, int> stock = new();
Console.WriteLine(stock.GetValueOrDefault("nut") < 1);
Console.WriteLine(stock.Count);
= True
= 0
> Неизвестная деталь считается нулём, и отдельная проверка не нужна. Сам вопрос ничего в словарь не добавил.
```

```order
В каком порядке `Take` должен работать?
1. узнать остаток
2. сравнить с нужным количеством
3. при нехватке ответить false
4. уменьшить остаток
5. ответить true
> Менять можно только после всех проверок.
```

```bug
Склад уходит в минус. Где ошибка?
---
public bool Take(string part, int amount)
{
    stock[part] -= amount; <-
    return stock[part] >= 0;
}
> Сначала изменили, потом проверили. Отказ уже ничего не исправит.
```

## Шаг второй: курьер

Курьеру нужны две вещи сразу: заряд и деталь. Если нет хотя бы одной, не должно измениться **ничего**.

```walk
public bool Deliver(string part, int amount)
{
    if (Energy < 20) return false;
    if (!warehouse.Take(part, amount)) return false;
    Energy -= 20;
    return true;
}
---
Сначала проверка, которая ничего не меняет
> 3
Склад сам решит: либо выдаст и уменьшит остаток, либо откажет
> 4
Обе проверки позади, можно тратить заряд
> 5
```

```quiz cs-q-502
Что сломается, если поменять третью и четвёртую строки местами?
- [x] Деталь заберут, а потом окажется, что ехать не на чем
- [ ] Ничего
- [ ] Заряд уйдёт в минус
> Правило «всё или ничего» программисты называют **атомарностью**.
```

```csharp run
using System.Collections.Generic;

Warehouse warehouse = new();
warehouse.Add("gear", 2);
Courier courier = new(warehouse, energy: 50);

for (int i = 0; i < 4; i++)
{
    bool ok = courier.Deliver("gear", 1);
    Console.WriteLine($"{(ok ? "delivered" : "stayed")}, energy {courier.Energy}, gears {warehouse.Count("gear")}");
}

class Courier(Warehouse warehouse, int energy)
{
    public int Energy { get; private set; } = energy;

    public bool Deliver(string part, int amount)
    {
        if (Energy < 20) return false;
        if (!warehouse.Take(part, amount)) return false;
        Energy -= 20;
        return true;
    }
}

class Warehouse
{
    private Dictionary<string, int> stock = new();
    public int Count(string part) => stock.GetValueOrDefault(part);
    public void Add(string part, int amount) => stock[part] = Count(part) + amount;
    public bool Take(string part, int amount)
    {
        if (Count(part) < amount) return false;
        stock[part] -= amount;
        return true;
    }
}
```

```text output
delivered, energy 30, gears 1
delivered, energy 10, gears 0
stayed, energy 10, gears 0
stayed, energy 10, gears 0
```

```quiz cs-q-503
Почему курьер получает склад через конструктор, а не создаёт свой?
- [ ] Внутри класса нельзя писать `new`
- [x] Склад должен быть один на всех
- [ ] Так короче
> Создай курьер свой склад, он бы возил детали из пустоты, а настоящий остаток не менялся бы.
```

## Шаг третий: команды

Команда — это текст. Сначала разрежь его на слова, потом реши, кто за них отвечает.

```csharp run
string[] commands = { "add bolt 12", "take bolt 5", "fly home" };

foreach (string command in commands)
{
    string[] words = command.Split(' ');
    string answer = words[0] switch
    {
        "add" => $"adding {words[2]} of {words[1]}",
        "take" => $"taking {words[2]} of {words[1]}",
        _ => "BAD COMMAND",
    };
    Console.WriteLine(answer);
}
```

```text output
adding 12 of bolt
taking 5 of bolt
BAD COMMAND
```

```predict cs-q-504
Что выведет программа?
---
string command = "take wire 2";
string[] words = command.Split(' ');
Console.WriteLine(words.Length);
Console.WriteLine(words[^1]);
= 3
= 2
> Три слова, последнее — количество. Пока это ещё текст.
```

```quiz cs-q-505
Метод `Execute` возвращает строку, а не печатает её. Зачем?
- [x] Ответ можно проверить, записать в журнал или показать на экране
- [ ] Печатать внутри метода запрещено
- [ ] Так быстрее
> Расчёт отдельно, показ отдельно. Это правило пригодится в каждой программе.
```

## Шаг четвёртый: опечатки

Человек обязательно ошибётся. Перечисли заранее, **как** именно, и на каждый случай приготовь ответ.

```pairs
Соедини команду с тем, что в ней не так.
add bolt = не хватает количества
give bolt 5 = неизвестное действие
add bolt five = количество не число
add bolt -3 = количество меньше единицы
> Проверять удобно в этом же порядке: сначала форма, потом смысл.
```

```csharp run
string[] commands = { "add bolt 5", "add bolt", "give bolt 5", "add bolt five", "add bolt -3" };
foreach (string command in commands) Console.WriteLine($"{command,-14} {Check(command)}");

string Check(string command)
{
    string[] words = command.Split(' ');
    if (words.Length != 3) return "BAD COMMAND";
    if (words[0] is not ("add" or "take")) return "BAD COMMAND";
    if (!int.TryParse(words[2], out int amount) || amount < 1) return "BAD AMOUNT";
    return "OK";
}
```

```text output
add bolt 5     OK
add bolt       BAD COMMAND
give bolt 5    BAD COMMAND
add bolt five  BAD AMOUNT
add bolt -3    BAD AMOUNT
```

Каждая строка отсекает одну беду и сразу выходит. До последней доходит только верная команда.

```bug
На команде `add bolt` пульт падает. Какая строка стоит не на своём месте?
---
string[] words = command.Split(' ');
bool number = int.TryParse(words[2], out int amount); <-
if (words.Length != 3) return "BAD COMMAND";
if (!number) return "BAD AMOUNT";
> Третье слово читают раньше, чем убедились, что оно есть.
```

```quiz cs-q-506
Почему здесь `TryParse`, а не `try` с `catch`?
- [ ] `catch` не ловит `FormatException`
- [ ] `try` нельзя писать в методе
- [x] Опечатка в команде — обычное дело, а не поломка
> Исключения оставь для неожиданного.
```

## Шаг пятый: утренний отчёт

Рен хочет видеть, чего мало. Это вопрос к данным, а для них есть LINQ.

```csharp run
using System.Collections.Generic;
using System.Linq;

Dictionary<string, int> stock = new() { ["wire"] = 2, ["bolt"] = 11, ["gear"] = 4 };

foreach (var (part, count) in stock.Where(p => p.Value < 5).OrderBy(p => p.Key))
{
    Console.WriteLine($"{part}: {count}");
}
```

```text output
gear: 4
wire: 2
```

```predict cs-q-507
Что выведет программа?
---
using System.Collections.Generic;
using System.Linq;

Dictionary<string, int> stock = new() { ["b"] = 9, ["a"] = 1, ["c"] = 3 };
Console.WriteLine(string.Join(" ", stock.Keys.Where(k => stock[k] < 5).OrderBy(k => k)));
= a c
> Девятка не прошла отбор. Остались `a` и `c` по алфавиту.
```

```quiz cs-q-508
Рен попросил порог не 5, а 10. Где должно лежать это число?
- [ ] В каждом условии
- [ ] В названии метода
- [x] В одном месте: параметр метода `LowStock(int limit)` или константа
> Требования меняются. Число с именем меняют один раз.
```

## Пять шагов к пульту

Каждый шаг — отдельное задание. Следующее начинается с готового кода предыдущего, поэтому можно продолжить даже после сложного места:

1. **Склад.** Храни остатки деталей и безопасно добавляй или забирай их.
2. **Курьер.** Свяжи робота со складом; сначала проверь заряд и остаток, потом меняй состояние.
3. **Команды.** Разбери действие, деталь и количество из текста.
4. **Защита от опечаток.** Не позволяй неизвестным командам и неверному количеству уронить пульт.
5. **Утренний отчёт.** Найди детали с малым остатком и выведи их по алфавиту.

## Рубрика готовности

- Склад показывает верный остаток после добавления и выдачи; неудачная выдача ничего не списывает.
- Неудачная доставка оставляет заряд и склад без изменений.
- Неверная команда или количество получает ответ, а пульт продолжает работу.
- Утренний отчёт включает только детали с малым остатком и сортирует их по названию.

## Если робот берёт деталь раньше проверки

Здесь робот списывает болт, а только потом проверяет заряд. Запусти программу и посмотри, почему порядок действий опасен:

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int> { ["bolt"] = 1 };
int energy = 10;

if (stock["bolt"] > 0)
{
    stock["bolt"]--;
    if (energy < 20)
    {
        Console.WriteLine("LOW ENERGY");
    }
}

Console.WriteLine($"Bolts: {stock["bolt"]}");
Console.WriteLine($"Energy: {energy}");
```

```text output
LOW ENERGY
Bolts: 0
Energy: 10
```

```quiz cs-q-120
Почему заряд проверяют до того, как взять деталь со склада?
- [ ] Чтобы робот потратил меньше времени на проверку
- [x] Иначе деталь исчезнет со склада, а доставки не будет
- [ ] Чтобы заряд автоматически пополнился
> Сначала проверь все условия доставки, и только потом меняй склад и заряд.
```

```work
Как проверить изменение от ввода до отчёта
В складскую программу добавляют возврат детали. Команда заранее записывает короткую проверку. На складе две детали, одну выдали, затем вернули. Что покажет отчёт? Если в ответе на команду написано «Принято», а в отчёте осталась одна деталь, стоит проверить, откуда отчёт берёт остаток.
+ одна проверка связывает ввод, изменение данных и вывод
- отдельно нужно проверить отказ, например повторный возврат той же детали
```

## Весь пульт целиком

Вот маленький работающий пульт: все пять шагов вместе. Прочитай его сверху вниз и найди каждую часть.

```csharp run
using System.Collections.Generic;
using System.Linq;

Panel panel = new(new Warehouse());
string[] commands = { "add bolt 6", "add gear 3", "take bolt 4", "take gear 9", "add gear", "take bolt x" };

foreach (string command in commands)
{
    Console.WriteLine($"> {command,-12} {panel.Execute(command)}");
}
Console.WriteLine($"LOW: {string.Join(", ", panel.Low(5))}");

class Panel(Warehouse warehouse)
{
    public string Execute(string command)
    {
        string[] words = command.Split(' ');
        if (words.Length != 3) return "BAD COMMAND";
        if (!int.TryParse(words[2], out int amount) || amount < 1) return "BAD AMOUNT";

        switch (words[0])
        {
            case "add":
                warehouse.Add(words[1], amount);
                return "OK";
            case "take":
                return warehouse.Take(words[1], amount) ? "OK" : "NO";
            default:
                return "BAD COMMAND";
        }
    }

    public IEnumerable<string> Low(int limit) =>
        warehouse.Parts.Where(p => warehouse.Count(p) < limit).OrderBy(p => p);
}

class Warehouse
{
    private Dictionary<string, int> stock = new();
    public IEnumerable<string> Parts => stock.Keys;
    public int Count(string part) => stock.GetValueOrDefault(part);
    public void Add(string part, int amount) => stock[part] = Count(part) + amount;
    public bool Take(string part, int amount)
    {
        if (Count(part) < amount) return false;
        stock[part] -= amount;
        return true;
    }
}
```

```text output
> add bolt 6   OK
> add gear 3   OK
> take bolt 4  OK
> take gear 9  NO
> add gear     BAD COMMAND
> take bolt x  BAD AMOUNT
LOW: bolt, gear
```

```quiz cs-q-509
Нужна новая команда `count bolt`. Сколько мест придётся изменить?
- [ ] Всю программу
- [x] Одно: метод `Execute`
- [ ] Склад, пульт и отчёт
> Склад уже умеет отвечать, сколько осталось. Осталось научить пульт новому слову и тому, что слов бывает два.
```

```pairs
Соедини тему курса с местом, где она пригодилась.
строки = разбор команды
словарь = остатки деталей
классы = пульт, склад и курьер
LINQ = отчёт о малых остатках
условия = проверки опечаток
> Программа собирается из того, что ты уже знаешь. Нового здесь только порядок сборки.
```

## Как проверять проект

Напиши команды, которые должны сработать, и команды, которые должны **не** сработать. Рядом — ожидаемый ответ.

```csharp run
var tests = new[]
{
    ("5 + 2", 7),
    ("9 + 1", 10),
    ("0 + 0", 0),
};

int failed = 0;
foreach (var (text, expected) in tests)
{
    string[] parts = text.Split(" + ");
    int actual = int.Parse(parts[0]) + int.Parse(parts[1]);
    if (actual == expected) continue;
    failed++;
    Console.WriteLine($"{text}: expected {expected}, got {actual}");
}
Console.WriteLine(failed == 0 ? "all good" : $"{failed} failed");
```

```text output
all good
```

Такая табличка — простейший **автоматический тест**. Запускай её после каждой правки: сломаешь старое — узнаешь сразу.

```order
В каком порядке разумно делать проект?
1. самая простая часть, которая работает
2. проверка для неё
3. следующая часть поверх готовой
4. снова проверка всего
> Большая программа — это много маленьких, и каждая из них работала.
```

```quiz cs-q-510
Программа работает, но код неаккуратный. Когда приводить его в порядок?
- [ ] Никогда, работает же
- [ ] Перед началом следующего проекта
- [x] Сейчас, пока проверки зелёные
> Правка без изменения поведения называется **рефакторингом**. Проверки скажут, если что-то сдвинулось.
```

## Что дальше

Основы C# пройдены: переменные, условия, циклы, коллекции, классы, исключения и LINQ. С ними можно собрать очень многое.

```pairs
Соедини желание со следующим шагом.
писать увереннее = C#: уверенный код
делать сайты и сервисы = ASP.NET Core
делать игры = Unity
готовиться к собеседованиям = Алгоритмы и Паттерны
> Направление можно менять: основа у всех одна.
```

```quiz cs-q-511
Как быстрее всего закрепить пройденное?
- [x] Сделать свою маленькую программу, которая нужна тебе
- [ ] Перечитать все уроки
- [ ] Выучить все методы строк
> Список покупок, учёт тренировок, игра «угадай число». Своё доводят до конца охотнее.
```

## Что запомнить

- Раздели программу на части, у каждой одна забота: склад — остатки, курьер — заряд, пульт — команды.
- Сначала все проверки, потом изменения. Либо получилось всё, либо не изменилось ничего.
- Расчёт отдели от печати: метод возвращает ответ, а показывает его кто-то другой.
- Опечатки проверяй по порядку: форма команды, действие, количество.
- Делай маленький шаг, проверяй, иди дальше.
