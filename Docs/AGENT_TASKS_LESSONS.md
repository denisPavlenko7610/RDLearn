# Задачи: уроки 10–20 и задания со звёздочкой

Карточки для исполнителя. Сначала прочитай [как работать](AGENT_TASKS.md#как-работать). Одна карточка — одно изменение.

Код в карточках проверен 2026-12-23 на .NET 10 и в браузерном runner: примеры дают показанный вывод, `broken` не собирается, `crash` падает, заготовка (`starter`) не
проходит проверку. Бери его как есть. Прозу урока пиши сам: здесь даны только факты и порядок мыслей.

## Общие правила для каждого урока

**Файлы.** `content/courses/csharp/basic/cs-lesson-0NN/`: `lesson.md` переписать целиком, в `lesson.json` поднять `revision` на 1 и
поставить `"status": "review"`, в двух `cs-ex-*.json` заменить `title`, `statement`, `starterCode`, `tests`, `hints`, `solution` и
поднять `revision` на 1. Не менять `id`, `slug`, `order`, `moduleId`, `prerequisites`.

**Разделы `lesson.md` по порядку.** Образец — [урок 9](../content/courses/csharp/basic/cs-lesson-009/lesson.md).

1. `# Название` и одно-два предложения: что получится сделать.
2. `## Архив Горизонта` — до трёх предложений, проблема на станции. Готовый текст — в строке «Сюжет» карточки, источник и роли героев — [История](07_STORY.md).
3. Раздел с первым примером: сначала код `csharp run`, за ним `text output`, потом объяснение.
4. Вопрос в блоке `quiz`: ровно один `[x]`, объяснение после `>`.
5. Раздел с поломкой: `csharp run broken` или `csharp run crash`, затем просьба починить.
6. `## Что запомнить` — до трёх пунктов и одна-две ссылки на `learn.microsoft.com/dotnet/...`.

**Чего не писать.** «После урока ты сможешь», «Теория», «Цель», «Практика», пересказ заданий, «не выводи лишнего», слова Roslyn,
WebAssembly, CRLF. Приём, которого ещё не было в прошлых уроках, нельзя использовать без объяснения.

**Экранирование в JSON.** Код хранится одной строкой: перенос — `\n`, кавычка — `\"`. `expectedStdout` заканчивается `\n`. Проще собрать
файл через `JSON.stringify(value, null, 2)`, чем экранировать вручную.

**Готово, когда** прошли все команды из раздела [проверка урока](AGENT_TASKS.md#проверка-урока), урок открыт в браузере и каждый пример
в нём запущен кнопкой.

---

## CF-2296 — урок 10 «Массивы»

**Зависит от:** CF-2325 (режим `crash`). **Новое:** массив, индекс с нуля, `Length`, `foreach`. **Нельзя:** методы, `List`, LINQ.

**Сюжет.** Дельта всю неделю присылала показания, а журнал хранил только последнее. Иона просит сохранить все семь: по ним видно, где она шла. Заводить семь переменных Мира отказывается.

**Пример 1.** Один ящик с несколькими ячейками, нумерация с нуля.

```csharp run
int[] readings = { 12, 9, 15 };

Console.WriteLine(readings[0]);
Console.WriteLine(readings[2]);
Console.WriteLine($"Total: {readings.Length}");
```

```text output
12
15
Total: 3
```

**Пример 2.** Обойти все: `foreach` — когда номер не нужен, `for` — когда нужен.

```csharp run
int[] readings = { 12, 9, 15 };
int sum = 0;

foreach (int reading in readings)
{
    sum += reading;
}

Console.WriteLine($"Sum: {sum}");

for (int i = 0; i < readings.Length; i++)
{
    Console.WriteLine($"Day {i + 1}: {readings[i]}");
}
```

```text output
Sum: 36
Day 1: 12
Day 2: 9
Day 3: 15
```

**Вопрос.** «Что выведет `readings[1]`, если `int[] readings = { 5, 7, 9 };`?» Варианты: `5`, **`7`**, `9`. Объяснение: счёт с нуля, `[1]` —
вторая ячейка.

**Поломка.** `<=` вместо `<`. Программа успевает вывести все три числа и падает с `IndexOutOfRangeException`.

```csharp run crash
int[] readings = { 12, 9, 15 };

for (int i = 0; i <= readings.Length; i++)
{
    Console.WriteLine(readings[i]);
}
```

### cs-ex-019 «Журнал недели», easy

Условие: «В журнале семь показаний. Выведи их сумму, а на следующей строке — сколько дней показание было больше 20.»

```csharp starter
int[] readings = { 18, 22, 19, 25, 21, 17, 23 };

// Посчитай сумму и число дней с показанием больше 20
```

```csharp run
int[] readings = { 18, 22, 19, 25, 21, 17, 23 };
int sum = 0;
int days = 0;

foreach (int reading in readings)
{
    sum += reading;
    if (reading > 20)
    {
        days++;
    }
}

Console.WriteLine(sum);
Console.WriteLine(days);
```

```text output
145
4
```

Подсказки: «Сколько переменных нужно, чтобы запомнить два ответа?» → «Один `foreach` может и складывать, и считать.» → «Внутри цикла:
`sum += reading;`, а `days++` — только при `reading > 20`.»

### cs-ex-020 «Самый тёплый день», medium

Условие: «Зимой на станции всегда мороз. Программа ищет самый тёплый день и его номер, но отвечает `Day 0: 0`. Найди ошибку и исправь.»
Перенос: старт поиска с нуля ломается на отрицательных числах.

```csharp starter
int[] temperatures = { -12, -7, -9, -3, -15, -8, -5 };
int max = 0;
int day = 0;

for (int i = 0; i < temperatures.Length; i++)
{
    if (temperatures[i] > max)
    {
        max = temperatures[i];
        day = i + 1;
    }
}

Console.WriteLine($"Day {day}: {max}");
```

```csharp run
int[] temperatures = { -12, -7, -9, -3, -15, -8, -5 };
int max = temperatures[0];
int day = 1;

for (int i = 0; i < temperatures.Length; i++)
{
    if (temperatures[i] > max)
    {
        max = temperatures[i];
        day = i + 1;
    }
}

Console.WriteLine($"Day {day}: {max}");
```

```text output
Day 4: -3
```

Подсказки: «Есть ли в массиве число больше нуля?» → «Начинать сравнение стоит с настоящего показания.» → «Возьми за начало первый день:
`max = temperatures[0]`, `day = 1`.»

---

## CF-2297 — урок 11 «Методы»

**Новое:** метод с параметрами, `return`, вызов метода из метода, `void` одной фразой. **Нельзя:** классы, `=>`, перегрузки, `static`.

**Сюжет.** Рен скопировал формулу расхода в три отчёта, и в одном осталась опечатка. По этому отчёту Дельте выдали заряд на дорогу. «Выходит, она не вернулась из-за меня», — тихо говорит он.

**Пример 1.** Формула живёт в одном месте и имеет имя.

```csharp run
int Remaining(int charge, int hours)
{
    return charge - hours * 15;
}

Console.WriteLine(Remaining(100, 2));
Console.WriteLine(Remaining(80, 3));
```

```text output
70
35
```

**Пример 2.** Ответ одного метода можно сразу отдать другому.

```csharp run
int Remaining(int charge, int hours)
{
    return charge - hours * 15;
}

string Status(int charge)
{
    if (charge < 30)
    {
        return "LOW";
    }
    return "OK";
}

Console.WriteLine(Status(Remaining(100, 2)));
Console.WriteLine(Status(Remaining(80, 4)));
```

```text output
OK
LOW
```

**Вопрос.** «В программе есть `int Twice(int x) { return x * 2; }` и строка `Twice(5);`. Что появится на экране?» Варианты: `10`, **ничего**,
ошибка компиляции. Объяснение: `return` отдаёт значение программе, а на экран его выводит `Console.WriteLine`.

**Поломка.** Нет `return`: ошибка CS0161.

```csharp run broken
int Remaining(int charge, int hours)
{
    int result = charge - hours * 15;
}

Console.WriteLine(Remaining(100, 2));
```

### cs-ex-021 «Одна формула», easy

Условие: «Робот тратит 15 единиц в час. Формула остатка скопирована трижды, и в одной строке ошибка. Напиши метод `Remaining` с зарядом и
часами и вызови его три раза вместо формул.»

```csharp starter
Console.WriteLine(100 - 2 * 15);
Console.WriteLine(80 - 3 * 15);
Console.WriteLine(60 - 1 + 15);
```

```csharp run
int Remaining(int charge, int hours)
{
    return charge - hours * 15;
}

Console.WriteLine(Remaining(100, 2));
Console.WriteLine(Remaining(80, 3));
Console.WriteLine(Remaining(60, 1));
```

```text output
70
35
45
```

Подсказки: «Что в трёх строках одинаковое, а что меняется?» → «Меняются заряд и часы: это параметры.» → «Тело метода:
`return charge - hours * 15;`.» До CF-2232 задание проходит и простым исправлением знака: это известное ограничение, в текст не писать.

### cs-ex-022 «Безопасная зарядка», medium

Условие: «Заряд не бывает меньше 0 и больше 100. Допиши `Limit`, чтобы он удерживал число в этих границах, и используй его в `Charge`.»

```csharp starter
int Limit(int value)
{
    return value;
}

int Charge(int current, int added)
{
    return current + added;
}

Console.WriteLine(Charge(70, 20));
Console.WriteLine(Charge(90, 30));
Console.WriteLine(Charge(10, -40));
```

```csharp run
int Limit(int value)
{
    if (value < 0)
    {
        return 0;
    }
    if (value > 100)
    {
        return 100;
    }
    return value;
}

int Charge(int current, int added)
{
    return Limit(current + added);
}

Console.WriteLine(Charge(70, 20));
Console.WriteLine(Charge(90, 30));
Console.WriteLine(Charge(10, -40));
```

```text output
90
100
0
```

Подсказки: «Какие три случая бывают у числа?» → «`return` сразу завершает метод, поэтому `else` не обязателен.» → «В `Charge` верни
`Limit(current + added)`.»

---

## CF-2298 — урок 12 «List»

**Зависит от:** CF-2325. **Новое:** `using System.Collections.Generic;`, `List<T>`, `Add`, `Remove`, `Count`, `Contains`. **Нельзя:** `Queue`, LINQ.
**Объясни** строку `using` одной фразой: «подключает набор инструментов со списками».

**Сюжет.** К Рену выстроилась очередь на ремонт. Роботы приходят и уходят, а массив не умеет ни расти, ни сжиматься. Для поисков Дельты нужны все.

**Пример 1.**

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string>();
queue.Add("A7");
queue.Add("B2");
queue.Add("C3");
queue.Remove("A7");

Console.WriteLine($"Waiting: {queue.Count}");
Console.WriteLine($"Next: {queue[0]}");
```

```text output
Waiting: 2
Next: B2
```

**Пример 2.** Список можно заполнить сразу и спросить, есть ли в нём элемент.

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2" };

Console.WriteLine(queue.Contains("B2"));
Console.WriteLine(queue.Contains("D4"));
```

```text output
True
False
```

**Вопрос.** «В списке `"A7", "B2", "A7"`. Сколько элементов останется после `queue.Remove("A7")`?» Варианты: `1`, **`2`**, `3`. Объяснение: `Remove`
убирает только первое совпадение.

**Поломка.** Список меняется прямо во время обхода: `InvalidOperationException`.

```csharp run crash
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2", "C3" };

foreach (string robot in queue)
{
    if (robot == "A7")
    {
        queue.Remove(robot);
    }
}

Console.WriteLine(queue.Count);
```

Починка для текста: если имя известно, цикл не нужен, хватит `queue.Remove("A7")`. Отбор по условию ученик освоит в задании 024.

### cs-ex-023 «Очередь ремонта», easy

Условие: «Рен починил `A7`, и робот уехал. Следом приехал `D4`. Обнови очередь, выведи её длину и всех, кто ждёт, по одному на строке.»

```csharp starter
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2", "C3" };

// Обнови очередь и выведи её
```

```csharp run
using System.Collections.Generic;

List<string> queue = new List<string> { "A7", "B2", "C3" };
queue.Remove("A7");
queue.Add("D4");

Console.WriteLine(queue.Count);

foreach (string robot in queue)
{
    Console.WriteLine(robot);
}
```

```text output
3
B2
C3
D4
```

Подсказки: «Какой метод убирает, а какой добавляет?» → «Длина списка — `queue.Count`, без скобок.» → «Сначала `Remove` и `Add`, потом `Count`,
потом `foreach`.»

### cs-ex-024 «Кто готов к выезду», medium

Условие: «Нужны только роботы с зарядом не меньше 50. Программа удаляет остальных прямо во время обхода и падает. Собери подходящие заряды в
новый список `ready`, выведи их количество и сами значения.»

```csharp starter
using System.Collections.Generic;

List<int> charges = new List<int> { 15, 80, 5, 60, 95 };

foreach (int charge in charges)
{
    if (charge < 50)
    {
        charges.Remove(charge);
    }
}

Console.WriteLine(charges.Count);
```

```csharp run
using System.Collections.Generic;

List<int> charges = new List<int> { 15, 80, 5, 60, 95 };
List<int> ready = new List<int>();

foreach (int charge in charges)
{
    if (charge >= 50)
    {
        ready.Add(charge);
    }
}

Console.WriteLine(ready.Count);

foreach (int charge in ready)
{
    Console.WriteLine(charge);
}
```

```text output
3
80
60
95
```

Подсказки: «Можно ли ничего не удалять?» → «Создай пустой список и добавляй в него подходящих.» → «Условие теперь обратное:
`charge >= 50`.»

---

## CF-2299 — урок 13 «Dictionary»

**Зависит от:** CF-2325. **Новое:** `Dictionary<string, int>`, чтение и запись по ключу, `ContainsKey`, обход `Keys`. **Нельзя:** `TryGetValue` и `out`
(их вводит урок 18), `KeyValuePair`, LINQ.

**Сюжет.** Для Дельты нужны запасные части, а на складе сорок ящиков без подписей. Чтобы найти шестерёнки, Рен открывает все подряд. Иона предлагает подписать каждый.

**Пример 1.** Неудобный путь: два массива и поиск по номеру.

```csharp run
string[] names = { "bolt", "gear", "wire" };
int[] counts = { 40, 12, 7 };

for (int i = 0; i < names.Length; i++)
{
    if (names[i] == "gear")
    {
        Console.WriteLine(counts[i]);
    }
}
```

```text output
12
```

**Пример 2.** То же со словарём. Запись по новому ключу добавляет пару, по старому — заменяет значение.

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int>
{
    ["bolt"] = 40,
    ["gear"] = 12
};

stock["gear"] -= 2;
stock["wire"] = 7;

Console.WriteLine(stock["gear"]);
Console.WriteLine(stock.Count);
```

```text output
10
3
```

**Вопрос.** «В словаре одна пара: `"bolt"` → 40. Выполнили `stock["bolt"] = 5;`. Что в словаре?» Варианты: две пары с ключом `bolt`,
**одна пара со значением 5**, одна пара со значением 45. Объяснение: ключ уникален, присваивание заменяет значение.

**Поломка.** Чтение отсутствующего ключа: `KeyNotFoundException`. Починка — спросить `ContainsKey`.

```csharp run crash
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int> { ["bolt"] = 40 };

Console.WriteLine(stock["nut"]);
```

### cs-ex-025 «Склад Рена», easy

Условие: «Рен забрал 5 болтов. Уменьши остаток и выведи его. Затем выведи, сколько на складе проводов (`wire`): если такого ключа нет, выведи 0.
Сейчас на проводах программа падает.»

```csharp starter
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int>
{
    ["bolt"] = 40,
    ["gear"] = 12
};

Console.WriteLine(stock["bolt"]);
Console.WriteLine(stock["wire"]);
```

```csharp run
using System.Collections.Generic;

Dictionary<string, int> stock = new Dictionary<string, int>
{
    ["bolt"] = 40,
    ["gear"] = 12
};

stock["bolt"] -= 5;
Console.WriteLine(stock["bolt"]);

if (stock.ContainsKey("wire"))
{
    Console.WriteLine(stock["wire"]);
}
else
{
    Console.WriteLine(0);
}
```

```text output
35
0
```

Подсказки: «Что спросить у словаря перед чтением?» → «`stock.ContainsKey("wire")` отвечает `true` или `false`.» → «Читай `stock["wire"]` только
внутри `if`.»

### cs-ex-026 «Самый частый сигнал», medium

Условие: «Антенна записала сигналы за ночь. Посчитай, сколько раз пришёл каждый, и выведи самый частый и его количество через двоеточие.»

```csharp starter
using System.Collections.Generic;

string[] signals = { "PING", "SOS", "ACK", "SOS", "PING", "SOS" };
Dictionary<string, int> counts = new Dictionary<string, int>();

// Заполни counts, затем найди сигнал с наибольшим количеством
```

```csharp run
using System.Collections.Generic;

string[] signals = { "PING", "SOS", "ACK", "SOS", "PING", "SOS" };
Dictionary<string, int> counts = new Dictionary<string, int>();

foreach (string signal in signals)
{
    if (!counts.ContainsKey(signal))
    {
        counts[signal] = 0;
    }
    counts[signal]++;
}

string top = signals[0];

foreach (string signal in counts.Keys)
{
    if (counts[signal] > counts[top])
    {
        top = signal;
    }
}

Console.WriteLine($"{top}: {counts[top]}");
```

```text output
SOS: 3
```

Подсказки: «Задача из двух частей: сначала посчитать, потом выбрать.» → «Первая встреча: положи 0, затем в любом случае прибавь 1.» →
«Максимум ищется так же, как самый тёплый день в уроке про массивы.» Покажи обход `counts.Keys` в тексте урока одним предложением и
примером.

---

## CF-2300 — урок 14 «Классы»

**Новое:** класс, `new`, поля, метод объекта, `public`. **Нельзя:** свойства, конструкторы, `static`, наследование. **Важно:** классы пишутся
**после** команд программы, иначе ошибка CS8803. Строковому полю сразу давай значение `= "";`, иначе проверка выдаст предупреждение в вывод.

**Сюжет.** Дельта дома и привезла данные трёх роботов с Восточной линии. Они лежат в девяти переменных, и в ремонт уже уехал робот с чужим зарядом. Каждому нужна своя карточка.

**Пример 1.** Класс — чертёж, `new` строит по нему робота.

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

**Пример 2.** Объект не только хранит данные, но и сам с ними работает.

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

**Вопрос.** «`Robot a = new Robot(); Robot b = a; b.Energy = 5;` Чему равно `a.Energy`?» Варианты: `0`, **`5`**, ошибка. Объяснение: `new` был один,
значит робот один, а `a` и `b` — два имени для него.

**Поломка.** Забыт `public`: ошибка CS0122.

```csharp run broken
Robot scout = new Robot();
scout.Energy = 80;

Console.WriteLine(scout.Energy);

class Robot
{
    int Energy;
}
```

### cs-ex-027 «Паспорт робота», easy

Условие: «Программа уже умеет печатать паспорта, но чертежа робота нет. Опиши класс `Robot` с именем и зарядом.»

```csharp starter
Robot scout = new Robot();
scout.Name = "A7";
scout.Energy = 80;

Robot miner = new Robot();
miner.Name = "B2";
miner.Energy = 35;

Console.WriteLine($"{scout.Name} has {scout.Energy}");
Console.WriteLine($"{miner.Name} has {miner.Energy}");

// Опиши класс Robot здесь
```

```csharp run
Robot scout = new Robot();
scout.Name = "A7";
scout.Energy = 80;

Robot miner = new Robot();
miner.Name = "B2";
miner.Energy = 35;

Console.WriteLine($"{scout.Name} has {scout.Energy}");
Console.WriteLine($"{miner.Name} has {miner.Energy}");

class Robot
{
    public string Name = "";
    public int Energy;
}
```

```text output
A7 has 80
B2 has 35
```

Подсказки: «Какие поля использует программа?» → «Имя — текст, заряд — целое число, оба `public`.» → «`class Robot { public string Name = ""; … }`
в самом конце файла.»

### cs-ex-028 «Не ниже нуля», medium

Условие: «Час работы стоит 10 единиц. Допиши `Work`, чтобы робот тратил заряд, но никогда не уходил ниже нуля.»

```csharp starter
Robot robot = new Robot();
robot.Energy = 50;

robot.Work(3);
Console.WriteLine(robot.Energy);

robot.Work(5);
Console.WriteLine(robot.Energy);

class Robot
{
    public int Energy;

    public void Work(int hours)
    {
    }
}
```

```csharp run
Robot robot = new Robot();
robot.Energy = 50;

robot.Work(3);
Console.WriteLine(robot.Energy);

robot.Work(5);
Console.WriteLine(robot.Energy);

class Robot
{
    public int Energy;

    public void Work(int hours)
    {
        Energy -= hours * 10;
        if (Energy < 0)
        {
            Energy = 0;
        }
    }
}
```

```text output
20
0
```

Подсказки: «Метод видит поле `Energy` своего робота.» → «Сначала вычти, затем проверь, не ушёл ли заряд ниже нуля.» → «`Energy -= hours * 10;`, а
потом `if (Energy < 0)`.»

---

## CF-2301 — урок 15 «Свойства»

**Новое:** `get`, `set`, `value`, `private`, `{ get; private set; }`. **Нельзя:** `=>`, `init`, `Math.Clamp`.
**Отступление от прежнего плана:** `set`, который вызывает сам себя, не делай запускаемым примером. Он переполняет стек, а поведение
runner при этом не проверялось. Дай его вопросом.

**Сюжет.** Батарея доложила о заряде 500% и выбила предохранитель: кто-то записал число прямо в поле. «Поэтому я и не люблю, когда меняют напрямую», — говорит Кай. На этот раз с ним трудно спорить.

**Пример 1.** Поле принимает что угодно.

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

**Пример 2.** Свойство снаружи похоже на поле, но проверяет значение на входе.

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

**Вопрос.** «Внутри `set` свойства `Charge` написали `Charge = value;` вместо `charge = value;`. Что будет?» Варианты: ничего особенного,
**программа упадёт: `set` будет вызывать сам себя**, значение удвоится. Объяснение: большая буква обращается к свойству, маленькая — к полю.

**Поломка.** Менять значение может только сам объект: ошибка CS0272. Здесь же покажи короткую запись свойства.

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

### cs-ex-029 «Счётчик тревог», easy

Условие: «Счётчик тревог должны менять только сами тревоги. Добавь в класс свойство `Count`, которое снаружи можно лишь читать, и метод `Raise`,
который увеличивает его на 1.»

```csharp starter
AlarmCounter counter = new AlarmCounter();
counter.Raise();
counter.Raise();
counter.Raise();

Console.WriteLine(counter.Count);

class AlarmCounter
{
    // Добавь свойство Count и метод Raise
}
```

```csharp run
AlarmCounter counter = new AlarmCounter();
counter.Raise();
counter.Raise();
counter.Raise();

Console.WriteLine(counter.Count);

class AlarmCounter
{
    public int Count { get; private set; }

    public void Raise()
    {
        Count++;
    }
}
```

```text output
3
```

Подсказки: «Как в уроке закрыли счётчик двери?» → «`{ get; private set; }`: читают все, меняет только класс.» → «В `Raise` одна строка:
`Count++;`.»

### cs-ex-030 «Больше ста не бывает», medium

Условие: «Батарея верит любому числу. Исправь `set`: больше 100 превращай в 100, меньше 0 — в 0.»

```csharp starter
Battery battery = new Battery();

battery.Charge = 150;
Console.WriteLine(battery.Charge);

battery.Charge = -20;
Console.WriteLine(battery.Charge);

battery.Charge = 60;
Console.WriteLine(battery.Charge);

class Battery
{
    private int charge;

    public int Charge
    {
        get { return charge; }
        set { charge = value; }
    }
}
```

```csharp run
Battery battery = new Battery();

battery.Charge = 150;
Console.WriteLine(battery.Charge);

battery.Charge = -20;
Console.WriteLine(battery.Charge);

battery.Charge = 60;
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
            else if (value < 0)
            {
                charge = 0;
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
0
60
```

Подсказки: «Новое значение лежит в `value`.» → «Случаев три: слишком много, слишком мало, нормально.» → «`if` … `else if` … `else`, и в каждом
присваивай полю `charge`.»

---

## CF-2302 — урок 16 «Конструкторы»

**Новое:** конструктор с параметрами, второй конструктор. **Нельзя:** `: this(...)` в основном тексте, `record`, первичные конструкторы.

**Сюжет.** В патруль ушёл робот без имени. Вернуть его по рации нельзя: непонятно, кого звать.

**Пример 1.** Объект можно создать наполовину пустым.

```csharp run
Robot robot = new Robot();

Console.WriteLine($"[{robot.Name}] went on patrol");

class Robot
{
    public string Name { get; set; } = "";
}
```

```text output
[] went on patrol
```

**Пример 2.** Конструктор требует данные сразу. Он называется как класс и не имеет типа результата.

```csharp run
Robot robot = new Robot("A7");

Console.WriteLine($"[{robot.Name}] went on patrol");

class Robot
{
    public string Name { get; }

    public Robot(string name)
    {
        Name = name;
    }
}
```

```text output
[A7] went on patrol
```

**Вопрос.** «Конструктор выводит `created`. Программа: `Robot a = new Robot(); Robot b = new Robot(); Robot c = a;`. Сколько раз появится `created`?»
Варианты: `1`, **`2`**, `3`. Объяснение: конструктор работает при каждом `new`, а `c` — второе имя уже созданного робота.

**Поломка.** Пустой `new Robot()` больше не подходит: ошибка CS7036.

```csharp run broken
Robot robot = new Robot();

Console.WriteLine(robot.Name);

class Robot
{
    public string Name { get; }

    public Robot(string name)
    {
        Name = name;
    }
}
```

### cs-ex-031 «Имя обязательно», easy

Условие: «Робот должен получать имя и заряд в момент создания. Напиши для класса конструктор.»

```csharp starter
Robot robot = new Robot("A7", 80);

Console.WriteLine($"{robot.Name}: {robot.Energy}");

class Robot
{
    public string Name { get; } = "";
    public int Energy { get; }
}
```

```csharp run
Robot robot = new Robot("A7", 80);

Console.WriteLine($"{robot.Name}: {robot.Energy}");

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        Name = name;
        Energy = energy;
    }
}
```

```text output
A7: 80
```

Подсказки: «Сколько значений передают в скобках и какого они типа?» → «Заголовок: `public Robot(string name, int energy)`.» → «Внутри сохрани
параметры в свойства: `Name = name;`.»

### cs-ex-032 «Заводской заряд», medium

Условие: «Новые роботы приезжают с завода с зарядом 100, и указывать его каждый раз не хочется. Добавь второй конструктор, которому хватает
имени.»

```csharp starter
Robot used = new Robot("A7", 40);
Robot fresh = new Robot("B2");

Console.WriteLine($"{used.Name}: {used.Energy}");
Console.WriteLine($"{fresh.Name}: {fresh.Energy}");

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        Name = name;
        Energy = energy;
    }
}
```

```csharp run
Robot used = new Robot("A7", 40);
Robot fresh = new Robot("B2");

Console.WriteLine($"{used.Name}: {used.Energy}");
Console.WriteLine($"{fresh.Name}: {fresh.Energy}");

class Robot
{
    public string Name { get; }
    public int Energy { get; }

    public Robot(string name, int energy)
    {
        Name = name;
        Energy = energy;
    }

    public Robot(string name)
    {
        Name = name;
        Energy = 100;
    }
}
```

```text output
A7: 40
B2: 100
```

Подсказки: «У класса может быть два конструктора, если параметры разные.» → «Второй принимает только `string name`.» → «Заряд в нём —
постоянное число: `Energy = 100;`.»

---

## CF-2303 — урок 17 «Интерфейсы»

**Новое:** `interface`, реализация, массив интерфейсного типа. **Нельзя:** наследование классов, `is`, `as`, обобщения, `=>`.

**Сюжет.** Восточная линия прислала пять новых датчиков, и все устроены по-разному. Из-за каждого Рену приходится переписывать пульт.

**Пример 1.** Цепочка `if` растёт с каждым датчиком.

```csharp run
string[] kinds = { "temperature", "pressure" };

foreach (string kind in kinds)
{
    if (kind == "temperature")
    {
        Console.WriteLine("21 C");
    }
    else if (kind == "pressure")
    {
        Console.WriteLine("75 kPa");
    }
}
```

```text output
21 C
75 kPa
```

**Пример 2.** Интерфейс — обещание: «умею отвечать на `Read`». Цикл больше не меняется.

```csharp run
ISensor[] sensors = { new Thermometer(), new Barometer() };

foreach (ISensor sensor in sensors)
{
    Console.WriteLine(sensor.Read());
}

interface ISensor
{
    string Read();
}

class Thermometer : ISensor
{
    public string Read()
    {
        return "21 C";
    }
}

class Barometer : ISensor
{
    public string Read()
    {
        return "75 kPa";
    }
}
```

```text output
21 C
75 kPa
```

**Вопрос.** «У `Thermometer` есть ещё метод `Calibrate`. Что можно вызвать через `ISensor sensor = new Thermometer();`?» Варианты: оба метода,
**только `Read`**, ни одного. Объяснение: переменная знает лишь то, что обещает интерфейс.

**Поломка.** Обещание не выполнено: ошибка CS0535.

```csharp run broken
ISensor sensor = new Barometer();

Console.WriteLine(sensor.Read());

interface ISensor
{
    string Read();
}

class Barometer : ISensor
{
}
```

### cs-ex-033 «Новый датчик», easy

Условие: «На станцию привезли датчик влажности. Опиши класс `Hygrometer`, который отвечает `45 %`. Цикл и интерфейс не меняй.»

```csharp starter
ISensor[] sensors = { new Thermometer(), new Hygrometer() };

foreach (ISensor sensor in sensors)
{
    Console.WriteLine(sensor.Read());
}

interface ISensor
{
    string Read();
}

class Thermometer : ISensor
{
    public string Read()
    {
        return "21 C";
    }
}
```

```csharp run
ISensor[] sensors = { new Thermometer(), new Hygrometer() };

foreach (ISensor sensor in sensors)
{
    Console.WriteLine(sensor.Read());
}

interface ISensor
{
    string Read();
}

class Thermometer : ISensor
{
    public string Read()
    {
        return "21 C";
    }
}

class Hygrometer : ISensor
{
    public string Read()
    {
        return "45 %";
    }
}
```

```text output
21 C
45 %
```

Подсказки: «Посмотри, как устроен `Thermometer`.» → «После имени класса нужно `: ISensor`.» → «Метод `public string Read()` возвращает `"45 %"`.»

### cs-ex-034 «Общая смена», medium

Условие: «Бур, насос и вентилятор умеют работать, но в один список их не поставить. Опиши интерфейс `IWorker` и подключи к нему все три класса,
чтобы программа посчитала общую выработку.»

```csharp starter
IWorker[] workers = { new Drill(), new Pump(), new Fan() };
int total = 0;

foreach (IWorker worker in workers)
{
    total += worker.Work();
}

Console.WriteLine(total);

class Drill
{
    public int Work()
    {
        return 30;
    }
}

class Pump
{
    public int Work()
    {
        return 12;
    }
}

class Fan
{
    public int Work()
    {
        return 8;
    }
}
```

```csharp run
IWorker[] workers = { new Drill(), new Pump(), new Fan() };
int total = 0;

foreach (IWorker worker in workers)
{
    total += worker.Work();
}

Console.WriteLine(total);

interface IWorker
{
    int Work();
}

class Drill : IWorker
{
    public int Work()
    {
        return 30;
    }
}

class Pump : IWorker
{
    public int Work()
    {
        return 12;
    }
}

class Fan : IWorker
{
    public int Work()
    {
        return 8;
    }
}
```

```text output
50
```

Подсказки: «Что общего у трёх классов?» → «В интерфейсе только заголовок: `int Work();`.» → «Каждому классу допиши `: IWorker`.»

---

## CF-2304 — урок 18 «Исключения»

**Зависит от:** CF-2325. **Новое:** `try`, `catch`, тип и `Message` исключения, `throw` на чтение, `int.TryParse` и `out`. **Нельзя:** `finally`, свои типы
исключений, `catch` без типа.

**Сюжет.** Спутник прислал повреждённую телеметрию, и одно битое значение роняет весь пульт. «Семь лет назад так отключили Восточную линию, — говорит Кай. — Тогда я решил, что безопаснее всё запретить».

**Поломка идёт первой.** Ученик сначала видит падение: `FormatException`.

```csharp run crash
string packet = "12a";
int value = int.Parse(packet);

Console.WriteLine(value);
Console.WriteLine("Station is online");
```

**Пример 1.** Падение поймано, программа живёт дальше.

```csharp run
string packet = "12a";

try
{
    int value = int.Parse(packet);
    Console.WriteLine(value);
}
catch (FormatException)
{
    Console.WriteLine("Damaged packet");
}

Console.WriteLine("Station is online");
```

```text output
Damaged packet
Station is online
```

**Пример 2.** Если плохие данные — обычное дело, лучше спросить заранее. `out` кладёт результат в новую переменную.

```csharp run
string[] packets = { "42", "12a" };

foreach (string packet in packets)
{
    if (int.TryParse(packet, out int value))
    {
        Console.WriteLine(value);
    }
    else
    {
        Console.WriteLine("Damaged packet");
    }
}
```

```text output
42
Damaged packet
```

**Вопрос.** «В `try` три строки: вывести `A`, выполнить `int.Parse("x")`, вывести `B`. В `catch (FormatException)` выводится `C`. Что на экране?» Варианты:
`A B C`, **`A C`**, `C`. Объяснение: после ошибки остаток `try` пропускается, а уже выведенное остаётся.

### cs-ex-035 «Повреждённая телеметрия», easy

Условие: «Часть пакетов повреждена, и программа падает. Сложи целые пакеты, повреждённые посчитай отдельно и выведи оба числа.»

```csharp starter
string[] packets = { "40", "x7", "35" };
int sum = 0;
int damaged = 0;

foreach (string packet in packets)
{
    sum += int.Parse(packet);
}

Console.WriteLine($"Sum: {sum}");
Console.WriteLine($"Damaged: {damaged}");
```

```csharp run
string[] packets = { "40", "x7", "35" };
int sum = 0;
int damaged = 0;

foreach (string packet in packets)
{
    if (int.TryParse(packet, out int value))
    {
        sum += value;
    }
    else
    {
        damaged++;
    }
}

Console.WriteLine($"Sum: {sum}");
Console.WriteLine($"Damaged: {damaged}");
```

```text output
Sum: 75
Damaged: 1
```

Подсказки: «Плохие пакеты здесь ожидаемы: лучше спросить заранее.» → «`int.TryParse(packet, out int value)` отвечает `true` или `false`.» → «В `if`
прибавляй `value`, в `else` увеличивай `damaged`.»

### cs-ex-036 «Битый блок», medium

Условие: «Метод `ReadBlock` менять нельзя: он принадлежит спутнику. Второй блок повреждён, и чтение обрывается. Сделай так, чтобы вместо него
выводилось сообщение ошибки, а третий блок всё равно прочитался.»

```csharp starter
for (int number = 1; number <= 3; number++)
{
    Console.WriteLine(ReadBlock(number));
}

int ReadBlock(int number)
{
    if (number == 2)
    {
        throw new InvalidOperationException("Block 2 is damaged");
    }
    return number * 10;
}
```

```csharp run
for (int number = 1; number <= 3; number++)
{
    try
    {
        Console.WriteLine(ReadBlock(number));
    }
    catch (InvalidOperationException error)
    {
        Console.WriteLine(error.Message);
    }
}

int ReadBlock(int number)
{
    if (number == 2)
    {
        throw new InvalidOperationException("Block 2 is damaged");
    }
    return number * 10;
}
```

```text output
10
Block 2 is damaged
30
```

Подсказки: «Что должно повторяться после ошибки: весь цикл или один шаг?» → «Поставь `try` внутрь цикла.» → «Текст ошибки:
`catch (InvalidOperationException error)` и `error.Message`.»

---

## CF-2305 — урок 19 «LINQ»

**Новое:** `using System.Linq;`, лямбда `charge => charge >= 50`, `Where`, `Select`, `OrderBy`, `Max`, `Count`, `ToList`. **Нельзя:** синтаксис `from … select`,
`GroupBy`, `Join`, отложенное выполнение.

**Сюжет.** Иона каждое утро собирает сводку по роботам, и каждый вопрос — новый цикл на десять строк. До рассвета нужны ответы сразу на все.

**Пример 1.** Знакомый цикл.

```csharp run
using System.Collections.Generic;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = new List<int>();

foreach (int charge in charges)
{
    if (charge >= 50)
    {
        ready.Add(charge);
    }
}

Console.WriteLine(ready.Count);
```

```text output
2
```

**Пример 2.** То же одной строкой, и ещё два вопроса к тем же данным.

```csharp run
using System.Collections.Generic;
using System.Linq;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = charges.Where(charge => charge >= 50).ToList();

Console.WriteLine(ready.Count);
Console.WriteLine(charges.Max());

foreach (string label in charges.Select(charge => $"{charge}%"))
{
    Console.WriteLine(label);
}
```

```text output
2
80
15%
80%
5%
60%
```

Читай лямбду вслух: «возьми заряд, у которого заряд не меньше 50».

**Вопрос.** «Что станет с массивом `charges` после `charges.Where(charge => charge >= 50)`?» Варианты: останутся два числа, **ничего не изменится**, массив
опустеет. Объяснение: LINQ отвечает новой последовательностью, исходные данные не трогает.

**Поломка.** Забыт `using System.Linq;`: ошибка CS1061.

```csharp run broken
int[] charges = { 15, 80, 5, 60 };

Console.WriteLine(charges.Where(charge => charge >= 50));
```

После добавления `using` эта программа выведет не числа, а длинное имя типа: последовательность нужно посчитать или обойти. Предупреди и
предложи дописать `.Count()`.

### cs-ex-037 «Готовы к выезду», easy

Условие: «Выведи заряды не меньше 50 по возрастанию. Перепиши цикл через `Where` и `OrderBy`.»

```csharp starter
using System.Linq;

int[] charges = { 15, 80, 5, 60, 95 };

foreach (int charge in charges)
{
    if (charge >= 50)
    {
        Console.WriteLine(charge);
    }
}
```

```csharp run
using System.Linq;

int[] charges = { 15, 80, 5, 60, 95 };

foreach (int charge in charges.Where(charge => charge >= 50).OrderBy(charge => charge))
{
    Console.WriteLine(charge);
}
```

```text output
60
80
95
```

Подсказки: «Цикл выводит верные числа, но порядок не тот.» → «Перенеси условие из `if` в `Where`.» → «`OrderBy(charge => charge)` сортирует по самому
числу.»

### cs-ex-038 «Каталог деталей», medium

Условие: «Для каталога нужны детали с названием длиннее трёх букв: заглавными и по алфавиту. Собери запрос из `Where`, `Select` и `OrderBy`.»

```csharp starter
using System.Linq;

string[] parts = { "gear", "nut", "antenna", "bolt" };

foreach (string part in parts)
{
    Console.WriteLine(part);
}
```

```csharp run
using System.Linq;

string[] parts = { "gear", "nut", "antenna", "bolt" };

foreach (string part in parts.Where(part => part.Length > 3).Select(part => part.ToUpper()).OrderBy(part => part))
{
    Console.WriteLine(part);
}
```

```text output
ANTENNA
BOLT
GEAR
```

Подсказки: «Три требования — три метода подряд.» → «Длина — `part.Length`, заглавные — `part.ToUpper()`, как в уроке про строки.» →
«`parts.Where(…).Select(…).OrderBy(…)`.»

---

## CF-2306 — урок 20 «Пульт станции»

**Зависит от:** CF-2296–2305 и CF-2326 (число заданий больше 40). **Включает:** CF-2239. **Новое:** только `Split`.

Это проект, а не урок с новой темой. Пять этапов, каждый — отдельное задание. Заготовка следующего этапа — эталон предыдущего плюс новые
команды и пустые методы, поэтому ученик, застрявший на этапе, может продолжить с готового кода.

| Этап | ID | Название | Сложность | Что добавляется |
|---|---|---|---|---|
| 1 | `cs-ex-039` | Склад | medium | `Warehouse` на `Dictionary` |
| 2 | `cs-ex-040` | Курьер | medium | `Robot`, который берёт детали со склада |
| 3 | `cs-ex-041`, новый | Команды | medium | разбор строки, метод `Execute` |
| 4 | `cs-ex-042`, новый | Защита от опечаток | medium | проверка ввода, пульт не падает |
| 5 | `cs-ex-043`, новый | Утренний отчёт | medium | LINQ по складу |

Новые файлы создай рядом со старыми и перечисли все пять ID по порядку в `exerciseIds`. `revision` новых заданий — 1. Название урока смени на
«Пульт станции».

**Сюжет.** Все отсеки ожили, но ими некому управлять. Нужен пульт, который соберёт вместе всё, что ты уже умеешь. Проверять его будет сам Кай.

**Текст урока.** Покажи готовый пульт в действии, объясни `Split` и дай схему: команда → `Execute` → склад или робот → ответ. Поломка: ошибка
проектирования, при которой робот сначала берёт деталь, а потом узнаёт, что сел. Вопрос: «Почему заряд проверяют до того, как взять
деталь?» Верный ответ: «Иначе деталь исчезнет со склада, а доставки не будет».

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

### Этап 1, cs-ex-039 «Склад»

Условие: «Собери склад. `Add` добавляет детали, `Count` отвечает, сколько их, `Take` забирает и возвращает `true`. Если деталей не хватает, `Take`
возвращает `false` и ничего не меняет.» Заготовка: тот же код, но тела трёх методов возвращают `0`, `false` или пусты.

```csharp run
using System.Collections.Generic;

Warehouse warehouse = new Warehouse();
warehouse.Add("bolt", 5);
warehouse.Add("bolt", 3);

Console.WriteLine(warehouse.Take("bolt", 6));
Console.WriteLine(warehouse.Take("bolt", 6));
Console.WriteLine(warehouse.Take("gear", 1));
Console.WriteLine(warehouse.Count("bolt"));

class Warehouse
{
    private Dictionary<string, int> stock = new Dictionary<string, int>();

    public int Count(string part)
    {
        if (stock.ContainsKey(part))
        {
            return stock[part];
        }
        return 0;
    }

    public void Add(string part, int amount)
    {
        stock[part] = Count(part) + amount;
    }

    public bool Take(string part, int amount)
    {
        if (Count(part) < amount)
        {
            return false;
        }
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

### Этап 2, cs-ex-040 «Курьер»

Условие: «Доставка стоит роботу 20 единиц заряда. `Deliver` возвращает `true`, если детали доставлены. При нехватке заряда или деталей робот
никуда не едет: ни склад, ни заряд не меняются.» Заготовка: `Deliver` возвращает `false`.

```csharp run
using System.Collections.Generic;

Warehouse warehouse = new Warehouse();
warehouse.Add("bolt", 5);
Robot robot = new Robot("A7", 50);

Console.WriteLine(robot.Deliver(warehouse, "bolt", 2));
Console.WriteLine(robot.Deliver(warehouse, "gear", 1));
Console.WriteLine(robot.Deliver(warehouse, "bolt", 1));
Console.WriteLine(robot.Deliver(warehouse, "bolt", 1));
Console.WriteLine($"Energy: {robot.Energy}");
Console.WriteLine($"Bolts: {warehouse.Count("bolt")}");

class Robot
{
    public string Name { get; }
    public int Energy { get; private set; }

    public Robot(string name, int energy)
    {
        Name = name;
        Energy = energy;
    }

    public bool Deliver(Warehouse warehouse, string part, int amount)
    {
        if (Energy < 20 || !warehouse.Take(part, amount))
        {
            return false;
        }
        Energy -= 20;
        return true;
    }
}

class Warehouse
{
    private Dictionary<string, int> stock = new Dictionary<string, int>();

    public int Count(string part)
    {
        if (stock.ContainsKey(part))
        {
            return stock[part];
        }
        return 0;
    }

    public void Add(string part, int amount)
    {
        stock[part] = Count(part) + amount;
    }

    public bool Take(string part, int amount)
    {
        if (Count(part) < amount)
        {
            return false;
        }
        stock[part] -= amount;
        return true;
    }
}
```

```text output
True
False
True
False
Energy: 10
Bolts: 2
```

### Этап 3, cs-ex-041 «Команды»

Условие: «Пульт получает команды текстом: действие, деталь, количество. `add` отвечает `OK`, `take` — `OK` или `NO`. Допиши `Execute`.» Заготовка:
`Execute` возвращает `""`. Класс `Robot` на этом этапе не используется, убери его, чтобы файл не разрастался.

```csharp run
using System.Collections.Generic;

Warehouse warehouse = new Warehouse();
string[] commands = { "add bolt 5", "take bolt 2", "take gear 1" };

foreach (string command in commands)
{
    Console.WriteLine(Execute(command));
}

Console.WriteLine($"bolt: {warehouse.Count("bolt")}");

string Execute(string command)
{
    string[] words = command.Split(' ');
    int amount = int.Parse(words[2]);

    if (words[0] == "add")
    {
        warehouse.Add(words[1], amount);
        return "OK";
    }
    if (warehouse.Take(words[1], amount))
    {
        return "OK";
    }
    return "NO";
}

class Warehouse
{
    private Dictionary<string, int> stock = new Dictionary<string, int>();

    public int Count(string part)
    {
        if (stock.ContainsKey(part))
        {
            return stock[part];
        }
        return 0;
    }

    public void Add(string part, int amount)
    {
        stock[part] = Count(part) + amount;
    }

    public bool Take(string part, int amount)
    {
        if (Count(part) < amount)
        {
            return false;
        }
        stock[part] -= amount;
        return true;
    }
}
```

```text output
OK
OK
NO
bolt: 3
```

### Этап 4, cs-ex-042 «Защита от опечаток»

Условие: «Операторы ошибаются, и пульт падает. Если слов не три или действие неизвестно, ответь `BAD COMMAND`. Если количество не число или меньше
единицы — `BAD AMOUNT`.» Заготовка: эталон этапа 3 с новым массивом `commands`; она падает на второй команде.

```csharp run
using System.Collections.Generic;

Warehouse warehouse = new Warehouse();
string[] commands = { "add bolt 5", "add bolt x", "fly", "add bolt -3", "fly bolt 1", "take bolt 2" };

foreach (string command in commands)
{
    Console.WriteLine(Execute(command));
}

Console.WriteLine($"bolt: {warehouse.Count("bolt")}");

string Execute(string command)
{
    string[] words = command.Split(' ');
    if (words.Length != 3 || (words[0] != "add" && words[0] != "take"))
    {
        return "BAD COMMAND";
    }
    if (!int.TryParse(words[2], out int amount) || amount < 1)
    {
        return "BAD AMOUNT";
    }

    if (words[0] == "add")
    {
        warehouse.Add(words[1], amount);
        return "OK";
    }
    if (warehouse.Take(words[1], amount))
    {
        return "OK";
    }
    return "NO";
}

class Warehouse
{
    private Dictionary<string, int> stock = new Dictionary<string, int>();

    public int Count(string part)
    {
        if (stock.ContainsKey(part))
        {
            return stock[part];
        }
        return 0;
    }

    public void Add(string part, int amount)
    {
        stock[part] = Count(part) + amount;
    }

    public bool Take(string part, int amount)
    {
        if (Count(part) < amount)
        {
            return false;
        }
        stock[part] -= amount;
        return true;
    }
}
```

```text output
OK
BAD AMOUNT
BAD COMMAND
BAD AMOUNT
BAD COMMAND
OK
bolt: 3
```

### Этап 5, cs-ex-043 «Утренний отчёт»

Условие: «Утром Рен хочет видеть, чего осталось меньше 5. Допиши `LowStock`: названия таких деталей по алфавиту.» Заготовка: `LowStock` возвращает
пустой список. `Execute` и проверки из этапа 4 остаются в файле.

```csharp run
using System.Collections.Generic;
using System.Linq;

Warehouse warehouse = new Warehouse();
string[] commands = { "add bolt 12", "add wire 2", "add gear 4", "take bolt 1" };

foreach (string command in commands)
{
    Execute(command);
}

Console.WriteLine("LOW STOCK");

foreach (string part in warehouse.LowStock())
{
    Console.WriteLine($"{part}: {warehouse.Count(part)}");
}

string Execute(string command)
{
    string[] words = command.Split(' ');
    if (words.Length != 3 || (words[0] != "add" && words[0] != "take"))
    {
        return "BAD COMMAND";
    }
    if (!int.TryParse(words[2], out int amount) || amount < 1)
    {
        return "BAD AMOUNT";
    }

    if (words[0] == "add")
    {
        warehouse.Add(words[1], amount);
        return "OK";
    }
    if (warehouse.Take(words[1], amount))
    {
        return "OK";
    }
    return "NO";
}

class Warehouse
{
    private Dictionary<string, int> stock = new Dictionary<string, int>();

    public int Count(string part)
    {
        if (stock.ContainsKey(part))
        {
            return stock[part];
        }
        return 0;
    }

    public void Add(string part, int amount)
    {
        stock[part] = Count(part) + amount;
    }

    public bool Take(string part, int amount)
    {
        if (Count(part) < amount)
        {
            return false;
        }
        stock[part] -= amount;
        return true;
    }

    public List<string> LowStock()
    {
        return stock.Keys.Where(part => stock[part] < 5).OrderBy(part => part).ToList();
    }
}
```

```text output
LOW STOCK
gear: 4
wire: 2
```

**Готово дополнительно, когда** эталон каждого этапа запущен как продолжение предыдущего, а в уроке нет решения ни одного этапа.

---

## CF-2315 — задания со звёздочкой

**Зависит от:** CF-2326 и поля `optional` из [карточки платформы](AGENT_TASKS.md#cf-2315--m--задания-со-звёздочкой-платформа). По одному `hard` в последнем уроке каждого модуля, в
конце `exerciseIds`. Подсказок три, последняя не раскрывает решение целиком.

### cs-ex-044 «Время в пути», урок 4

Условие: «Зонд летел 7384 секунды. Выведи часы, минуты и секунды на трёх строках.» Заготовка: `int total = 7384;`.

```csharp run
int total = 7384;

Console.WriteLine(total / 3600);
Console.WriteLine(total % 3600 / 60);
Console.WriteLine(total % 60);
```

```text output
2
3
4
```

### cs-ex-045 «Код из космоса», урок 9

Условие: «Антенна поймала число 6. Чётное делят пополам, нечётное умножают на 3 и прибавляют 1. Сколько шагов до единицы?» Заготовка:
`int number = 6;`.

```csharp run
int number = 6;
int steps = 0;

while (number != 1)
{
    if (number % 2 == 0)
    {
        number /= 2;
    }
    else
    {
        number = number * 3 + 1;
    }
    steps++;
}

Console.WriteLine(steps);
```

```text output
8
```

### cs-ex-046 «Две батареи», урок 13

Условие: «Шлюзу нужно ровно 40 единиц от двух разных батарей. Найди их и выведи номера через пробел, считая с единицы. Такая пара одна.»
Заготовка: массив и `int target = 40;`.

```csharp run
int[] batteries = { 12, 25, 9, 15, 30 };
int target = 40;

for (int i = 0; i < batteries.Length; i++)
{
    for (int j = i + 1; j < batteries.Length; j++)
    {
        if (batteries[i] + batteries[j] == target)
        {
            Console.WriteLine($"{i + 1} {j + 1}");
        }
    }
}
```

```text output
2 4
```

### cs-ex-047 «Маршрут», урок 17

Условие: «Маршрут состоит из переездов и зарядок. Переезд отнимает заряд, зарядка добавляет. Опиши интерфейс `IStep` и классы `Move` и `Recharge`, чтобы
программа вывела заряд после каждого шага.» Заготовка: команды до первого `interface`.

```csharp run
IStep[] route = { new Move(30), new Recharge(60), new Move(50) };
int energy = 50;

foreach (IStep step in route)
{
    energy = step.Apply(energy);
    Console.WriteLine(energy);
}

interface IStep
{
    int Apply(int energy);
}

class Move : IStep
{
    private int cost;

    public Move(int cost)
    {
        this.cost = cost;
    }

    public int Apply(int energy)
    {
        return energy - cost;
    }
}

class Recharge : IStep
{
    private int amount;

    public Recharge(int amount)
    {
        this.amount = amount;
    }

    public int Apply(int energy)
    {
        return energy + amount;
    }
}
```

```text output
20
80
30
```

### cs-ex-048 «Кого чинить первым», урок 20

Условие: «В журнале записи вида `робот состояние`. Выведи роботов с ошибками: сначала тех, у кого ошибок больше, при равенстве — по алфавиту.»
Заготовка: массив `log` и два `using`. `ThenBy` в уроках не было: назови его во второй подсказке.

```csharp run
using System.Collections.Generic;
using System.Linq;

string[] log = { "A7 ERROR", "C3 ERROR", "B2 OK", "A7 ERROR", "B2 ERROR", "A7 OK" };
Dictionary<string, int> errors = new Dictionary<string, int>();

foreach (string line in log)
{
    string[] words = line.Split(' ');
    if (words[1] == "ERROR")
    {
        if (!errors.ContainsKey(words[0]))
        {
            errors[words[0]] = 0;
        }
        errors[words[0]]++;
    }
}

foreach (string robot in errors.Keys.OrderByDescending(robot => errors[robot]).ThenBy(robot => robot))
{
    Console.WriteLine($"{robot}: {errors[robot]}");
}
```

```text output
A7: 2
B2: 1
C3: 1
```
