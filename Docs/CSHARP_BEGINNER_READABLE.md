# RDLearn — C# Beginner


## cs-ex-001 — Сигнал
Выведи READY одной строкой.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
Console.WriteLine("READY");
```
Ожидаемый вывод:
```text
READY
```


## cs-ex-002 — Журнал
Выведи ONLINE и SYSTEM OK на отдельных строках.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
Console.WriteLine("ONLINE");
Console.WriteLine("SYSTEM OK");
```
Ожидаемый вывод:
```text
ONLINE
SYSTEM OK
```


# Первый вывод

## Цель
Научиться применять тему «Первый вывод» в небольших программах.

## Архив Горизонта
Мира: Выведи READY одной строкой.

## Теория
Console.WriteLine выводит значение и переводит курсор на новую строку. Текст заключают в двойные кавычки; инструкция заканчивается точкой с запятой.

## Пример
```csharp
Console.WriteLine("ONLINE");
```

## Типичная ошибка
Без кавычек ONLINE воспринимается как имя, а не текст.

## Практика

- Сигнал: Выведи READY одной строкой.

- Журнал: Выведи ONLINE и SYSTEM OK на отдельных строках.


## cs-ex-003 — Заряд
Создай int charge со значением 75 и выведи его.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
int charge = 75;
Console.WriteLine(charge);
```
Ожидаемый вывод:
```text
75
```


## cs-ex-004 — Резерв
Увеличь reserve на 15 и выведи результат.

Стартовый код:
```csharp
int reserve = 20;
```
Решение:
```csharp
int reserve = 20;
reserve += 15;
Console.WriteLine(reserve);
```
Ожидаемый вывод:
```text
35
```


# Переменные

## Цель
Научиться применять тему «Переменные» в небольших программах.

## Архив Горизонта
Мира: Создай int charge со значением 75 и выведи его.

## Теория
Переменная имеет тип, имя и значение. Объявление int energy = 40 создаёт целочисленную переменную. Присваивание меняет её значение.

## Пример
```csharp
int energy = 40;
energy = 50;
Console.WriteLine(energy);
```

## Типичная ошибка
Не объявляй переменную повторно в той же области видимости.

## Практика

- Заряд: Создай int charge со значением 75 и выведи его.

- Резерв: Увеличь reserve на 15 и выведи результат.


## cs-ex-005 — Телеметрия
Объяви string name = "A7", int energy = 80 и выведи их по строкам.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
string name = "A7";
int energy = 80;
Console.WriteLine(name);
Console.WriteLine(energy);
```
Ожидаемый вывод:
```text
A7
80
```


## cs-ex-006 — Дробный заряд
Раздели 5.0 на 2 и выведи результат с точкой.

Стартовый код:
```csharp
double energy = 5.0;
```
Решение:
```csharp
double energy = 5.0;
Console.WriteLine((energy / 2).ToString(System.Globalization.CultureInfo.InvariantCulture));
```
Ожидаемый вывод:
```text
2.5
```


# Типы данных

## Цель
Научиться применять тему «Типы данных» в небольших программах.

## Архив Горизонта
Мира: Объяви string name = "A7", int energy = 80 и выведи их по строкам.

## Теория
int хранит целые числа, double — приближённые дробные, bool — true или false, string — текст. Тип определяет допустимые операции.

## Пример
```csharp
double distance = 2.5;
bool online = true;
Console.WriteLine(distance.ToString(System.Globalization.CultureInfo.InvariantCulture));
```

## Типичная ошибка
int не может хранить 2.5 без явного преобразования с потерей дробной части.

## Практика

- Телеметрия: Объяви string name = "A7", int energy = 80 и выведи их по строкам.

- Дробный заряд: Раздели 5.0 на 2 и выведи результат с точкой.


## cs-ex-007 — Энергия
Сложи основную и резервную энергию.

Стартовый код:
```csharp
int main = 40, reserve = 25;
```
Решение:
```csharp
int main = 40, reserve = 25;
Console.WriteLine(main + reserve);
```
Ожидаемый вывод:
```text
65
```


## cs-ex-008 — Контейнеры
Выведи остаток от деления 23 деталей на группы по 5.

Стартовый код:
```csharp
int parts = 23;
```
Решение:
```csharp
int parts = 23;
Console.WriteLine(parts % 5);
```
Ожидаемый вывод:
```text
3
```


# Арифметика

## Цель
Научиться применять тему «Арифметика» в небольших программах.

## Архив Горизонта
Мира: Сложи основную и резервную энергию.

## Теория
Операторы +, -, *, / и % выполняют арифметические операции. Умножение и деление имеют приоритет над сложением. Деление двух int отбрасывает дробную часть.

## Пример
```csharp
int boxes = 17;
Console.WriteLine(boxes / 5);
Console.WriteLine(boxes % 5);
```

## Типичная ошибка
Для дробного результата хотя бы один операнд должен быть дробного типа.

## Практика

- Энергия: Сложи основную и резервную энергию.

- Контейнеры: Выведи остаток от деления 23 деталей на группы по 5.


## cs-ex-009 — Порог
Выведи результат проверки energy >= 50.

Стартовый код:
```csharp
int energy = 50;
```
Решение:
```csharp
int energy = 50;
Console.WriteLine(energy >= 50);
```
Ожидаемый вывод:
```text
True
```


## cs-ex-010 — Готовность
Проверь, что заряд не меньше 50 и связь доступна.

Стартовый код:
```csharp
int energy = 80;
bool connected = false;
```
Решение:
```csharp
int energy = 80;
bool connected = false;
Console.WriteLine(energy >= 50 && connected);
```
Ожидаемый вывод:
```text
False
```


# Сравнения

## Цель
Научиться применять тему «Сравнения» в небольших программах.

## Архив Горизонта
Мира: Выведи результат проверки energy >= 50.

## Теория
Операторы >, <, >=, <=, ==, != возвращают bool. && требует истинности обоих условий, || — хотя бы одного, ! инвертирует значение.

## Пример
```csharp
int energy = 60;
Console.WriteLine(energy >= 50);
```

## Типичная ошибка
Не путай присваивание = и сравнение ==.

## Практика

- Порог: Выведи результат проверки energy >= 50.

- Готовность: Проверь, что заряд не меньше 50 и связь доступна.


## cs-ex-011 — Шлюз
Выведи OPEN при pressure >= 10, иначе CLOSED.

Стартовый код:
```csharp
int pressure = 10;
```
Решение:
```csharp
int pressure = 10;
if (pressure >= 10) Console.WriteLine("OPEN"); else Console.WriteLine("CLOSED");
```
Ожидаемый вывод:
```text
OPEN
```


## cs-ex-012 — Режим
Выведи ECO при energy < 20, иначе NORMAL.

Стартовый код:
```csharp
int energy = 12;
```
Решение:
```csharp
int energy = 12;
if (energy < 20) Console.WriteLine("ECO"); else Console.WriteLine("NORMAL");
```
Ожидаемый вывод:
```text
ECO
```


# Условия

## Цель
Научиться применять тему «Условия» в небольших программах.

## Архив Горизонта
Мира: Выведи OPEN при pressure >= 10, иначе CLOSED.

## Теория
if выполняет блок при истинном условии; else — при ложном. Фигурные скобки обозначают блок инструкций.

## Пример
```csharp
int energy = 30;
if (energy >= 50) { Console.WriteLine("OK"); }
else { Console.WriteLine("LOW"); }
```

## Типичная ошибка
Проверяй границу: >= включает равенство, > — нет.

## Практика

- Шлюз: Выведи OPEN при pressure >= 10, иначе CLOSED.

- Режим: Выведи ECO при energy < 20, иначе NORMAL.


## cs-ex-013 — Отчёт
Выведи Robot: R2, используя name.

Стартовый код:
```csharp
string name = "R2";
```
Решение:
```csharp
string name = "R2";
Console.WriteLine($"Robot: {name}");
```
Ожидаемый вывод:
```text
Robot: R2
```


## cs-ex-014 — Длина
Выведи длину сигнала.

Стартовый код:
```csharp
string signal = "READY";
```
Решение:
```csharp
string signal = "READY";
Console.WriteLine(signal.Length);
```
Ожидаемый вывод:
```text
5
```


# Строки

## Цель
Научиться применять тему «Строки» в небольших программах.

## Архив Горизонта
Мира: Выведи Robot: R2, используя name.

## Теория
Интерполяция $"...{value}..." вставляет значения в текст. Length возвращает число элементов UTF-16, для простого ASCII это число символов.

## Пример
```csharp
string name = "A7";
Console.WriteLine($"Robot: {name}");
```

## Типичная ошибка
Строки неизменяемы: операции над ними возвращают новые строки.

## Практика

- Отчёт: Выведи Robot: R2, используя name.

- Длина: Выведи длину сигнала.


## cs-ex-015 — Модули
Выведи числа от 1 до 4 по строкам.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
for (int i = 1; i <= 4; i++) Console.WriteLine(i);
```
Ожидаемый вывод:
```text
1
2
3
4
```


## cs-ex-016 — Сумма
Вычисли сумму от 1 до n включительно.

Стартовый код:
```csharp
int n = 5;
```
Решение:
```csharp
int n = 5, sum = 0;
for (int i = 1; i <= n; i++) sum += i;
Console.WriteLine(sum);
```
Ожидаемый вывод:
```text
15
```


# Цикл for

## Цель
Научиться применять тему «Цикл for» в небольших программах.

## Архив Горизонта
Мира: Выведи числа от 1 до 4 по строкам.

## Теория
for содержит инициализацию, условие продолжения и изменение счётчика. Он удобен, когда известно количество повторений.

## Пример
```csharp
for (int i = 0; i < 3; i++) Console.WriteLine(i);
```

## Типичная ошибка
i <= 3 при старте с нуля даёт четыре итерации.

## Практика

- Модули: Выведи числа от 1 до 4 по строкам.

- Сумма: Вычисли сумму от 1 до n включительно.


## cs-ex-017 — Разряд
Выводи заряд до нуля, не включая ноль.

Стартовый код:
```csharp
int energy = 3;
```
Решение:
```csharp
int energy = 3;
while (energy > 0) { Console.WriteLine(energy); energy--; }
```
Ожидаемый вывод:
```text
3
2
1
```


## cs-ex-018 — Шаги
Удваивай value, пока оно меньше 20; выведи количество удвоений.

Стартовый код:
```csharp
int value = 3;
```
Решение:
```csharp
int value = 3, steps = 0;
while (value < 20) { value *= 2; steps++; }
Console.WriteLine(steps);
```
Ожидаемый вывод:
```text
3
```


# Цикл while

## Цель
Научиться применять тему «Цикл while» в небольших программах.

## Архив Горизонта
Мира: Выводи заряд до нуля, не включая ноль.

## Теория
while проверяет условие перед каждой итерацией. Если условие сразу ложно, тело не выполняется ни разу.

## Пример
```csharp
int energy = 3;
while (energy > 0) { Console.WriteLine(energy); energy--; }
```

## Типичная ошибка
Если состояние не меняется, цикл может стать бесконечным.

## Практика

- Разряд: Выводи заряд до нуля, не включая ноль.

- Шаги: Удваивай value, пока оно меньше 20; выведи количество удвоений.


## cs-ex-019 — Сумма показаний
Сложи все элементы массива.

Стартовый код:
```csharp
int[] values = { 2, 5, 8 };
```
Решение:
```csharp
int[] values = { 2, 5, 8 };
int sum = 0;
foreach (int v in values) sum += v;
Console.WriteLine(sum);
```
Ожидаемый вывод:
```text
15
```


## cs-ex-020 — Максимум
Найди максимум непустого массива.

Стартовый код:
```csharp
int[] values = { -7, -2, -9 };
```
Решение:
```csharp
int[] values = { -7, -2, -9 };
int max = values[0];
foreach (int v in values) if (v > max) max = v;
Console.WriteLine(max);
```
Ожидаемый вывод:
```text
-2
```


# Массивы

## Цель
Научиться применять тему «Массивы» в небольших программах.

## Архив Горизонта
Мира: Сложи все элементы массива.

## Теория
Массив хранит фиксированное количество элементов одного типа. Индексы начинаются с нуля. Length задаёт длину. foreach перебирает элементы.

## Пример
```csharp
int[] values = { 2, 4, 6 };
foreach (int v in values) Console.WriteLine(v);
```

## Типичная ошибка
Последний допустимый индекс — Length - 1.

## Практика

- Сумма показаний: Сложи все элементы массива.

- Максимум: Найди максимум непустого массива.


## cs-ex-021 — Сложение
Реализуй Add и выведи результаты двух вызовов.

Стартовый код:
```csharp
int Add(int a, int b) => 0;
Console.WriteLine(Add(20, 22));
Console.WriteLine(Add(-2, 2));
```
Решение:
```csharp
int Add(int a, int b) => a + b;
Console.WriteLine(Add(20, 22));
Console.WriteLine(Add(-2, 2));
```
Ожидаемый вывод:
```text
42
0
```


## cs-ex-022 — Ограничение
Реализуй ClampEnergy: ограничь значение диапазоном 0..100.

Стартовый код:
```csharp
int ClampEnergy(int value) => value;
Console.WriteLine(ClampEnergy(-5));
Console.WriteLine(ClampEnergy(40));
Console.WriteLine(ClampEnergy(120));
```
Решение:
```csharp
int ClampEnergy(int value) => Math.Clamp(value, 0, 100);
Console.WriteLine(ClampEnergy(-5));
Console.WriteLine(ClampEnergy(40));
Console.WriteLine(ClampEnergy(120));
```
Ожидаемый вывод:
```text
0
40
100
```


# Методы

## Цель
Научиться применять тему «Методы» в небольших программах.

## Архив Горизонта
Мира: Реализуй Add и выведи результаты двух вызовов.

## Теория
Метод объединяет операции под именем. Параметры передают данные, return возвращает результат. В top-level программе можно объявлять локальные функции.

## Пример
```csharp
int Add(int a, int b) => a + b;
Console.WriteLine(Add(2, 3));
```

## Типичная ошибка
Метод с возвращаемым типом int должен возвращать int на всех достижимых путях.

## Практика

- Сложение: Реализуй Add и выведи результаты двух вызовов.

- Ограничение: Реализуй ClampEnergy: ограничь значение диапазоном 0..100.


## cs-ex-023 — Детали
Добавь Gear и Bolt, затем удали Gear. Выведи Count.

Стартовый код:
```csharp
var parts = new System.Collections.Generic.List<string>();
```
Решение:
```csharp
var parts = new System.Collections.Generic.List<string>();
parts.Add("Gear"); parts.Add("Bolt"); parts.Remove("Gear");
Console.WriteLine(parts.Count);
```
Ожидаемый вывод:
```text
1
```


## cs-ex-024 — Фильтр
Добавь положительные числа в новый список и выведи его элементы.

Стартовый код:
```csharp
int[] values = { -2, 0, 4, 7 };
```
Решение:
```csharp
int[] values = { -2, 0, 4, 7 };
var result = new System.Collections.Generic.List<int>();
foreach (int v in values) if (v > 0) result.Add(v);
foreach (int v in result) Console.WriteLine(v);
```
Ожидаемый вывод:
```text
4
7
```


# List

## Цель
Научиться применять тему «List» в небольших программах.

## Архив Горизонта
Мира: Добавь Gear и Bolt, затем удали Gear. Выведи Count.

## Теория
List<T> — изменяемая коллекция. Add добавляет элемент, Remove удаляет первое совпадение, Count возвращает количество.

## Пример
```csharp
var parts = new System.Collections.Generic.List<string>();
parts.Add("Gear");
Console.WriteLine(parts.Count);
```

## Типичная ошибка
Не изменяй список внутри foreach по этому же списку.

## Практика

- Детали: Добавь Gear и Bolt, затем удали Gear. Выведи Count.

- Фильтр: Добавь положительные числа в новый список и выведи его элементы.


## cs-ex-025 — Ресурс
Выведи количество Ore, либо 0 при отсутствии.

Стартовый код:
```csharp
var stock = new System.Collections.Generic.Dictionary<string,int> { ["Ore"] = 4 };
```
Решение:
```csharp
var stock = new System.Collections.Generic.Dictionary<string,int> { ["Ore"] = 4 };
Console.WriteLine(stock.TryGetValue("Ore", out int count) ? count : 0);
```
Ожидаемый вывод:
```text
4
```


## cs-ex-026 — Частота
Подсчитай количество A и B через словарь.

Стартовый код:
```csharp
string[] signals = { "A", "B", "A" };
```
Решение:
```csharp
string[] signals = { "A", "B", "A" };
var counts = new System.Collections.Generic.Dictionary<string,int>();
foreach (string s in signals) { counts.TryGetValue(s, out int n); counts[s] = n + 1; }
Console.WriteLine(counts["A"]); Console.WriteLine(counts["B"]);
```
Ожидаемый вывод:
```text
2
1
```


# Dictionary

## Цель
Научиться применять тему «Dictionary» в небольших программах.

## Архив Горизонта
Мира: Выведи количество Ore, либо 0 при отсутствии.

## Теория
Dictionary<TKey,TValue> связывает уникальный ключ со значением. TryGetValue позволяет проверить наличие ключа без исключения.

## Пример
```csharp
var stock = new System.Collections.Generic.Dictionary<string,int> { ["Ore"] = 4 };
if (stock.TryGetValue("Ore", out int count)) Console.WriteLine(count);
```

## Типичная ошибка
Обращение по отсутствующему ключу через индексатор вызывает исключение.

## Практика

- Ресурс: Выведи количество Ore, либо 0 при отсутствии.

- Частота: Подсчитай количество A и B через словарь.


## cs-ex-027 — Робот
Создай класс Robot с полем Energy и выведи заряд 30.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var robot = new Robot(); robot.Energy = 30;
Console.WriteLine(robot.Energy);
class Robot { public int Energy; }
```
Ожидаемый вывод:
```text
30
```


## cs-ex-028 — Два робота
Создай два экземпляра Robot с зарядом 10 и 20; выведи оба.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var a = new Robot(); var b = new Robot();
a.Energy = 10; b.Energy = 20;
Console.WriteLine(a.Energy); Console.WriteLine(b.Energy);
class Robot { public int Energy; }
```
Ожидаемый вывод:
```text
10
20
```


# Классы

## Цель
Научиться применять тему «Классы» в небольших программах.

## Архив Горизонта
Мира: Создай класс Robot с полем Energy и выведи заряд 30.

## Теория
Класс описывает данные и поведение объекта. new создаёт экземпляр. Поля экземпляров независимы. Объявления типов размещай после top-level инструкций.

## Пример
```csharp
var robot = new Robot();
robot.Energy = 10;
Console.WriteLine(robot.Energy);
class Robot { public int Energy; }
```

## Типичная ошибка
Не используй static для состояния, которое должно принадлежать отдельному объекту.

## Практика

- Робот: Создай класс Robot с полем Energy и выведи заряд 30.

- Два робота: Создай два экземпляра Robot с зарядом 10 и 20; выведи оба.


## cs-ex-029 — Свойство
Создай Battery с автосвойством Energy, установи 25 и выведи.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var b = new Battery(); b.Energy = 25; Console.WriteLine(b.Energy);
class Battery { public int Energy { get; set; } }
```
Ожидаемый вывод:
```text
25
```


## cs-ex-030 — Границы
Создай setter, ограничивающий Energy диапазоном 0..100; проверь -1 и 150.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var b = new Battery(); b.Energy = -1; Console.WriteLine(b.Energy); b.Energy = 150; Console.WriteLine(b.Energy);
class Battery { private int energy; public int Energy { get => energy; set => energy = Math.Clamp(value, 0, 100); } }
```
Ожидаемый вывод:
```text
0
100
```


# Свойства

## Цель
Научиться применять тему «Свойства» в небольших программах.

## Архив Горизонта
Мира: Создай Battery с автосвойством Energy, установи 25 и выведи.

## Теория
Свойство предоставляет доступ через get и set. Автосвойство хранит значение автоматически; явный setter позволяет проверять входные данные.

## Пример
```csharp
var b = new Battery(); b.Energy = 20;
Console.WriteLine(b.Energy);
class Battery { public int Energy { get; set; } }
```

## Типичная ошибка
В setter не присваивай значение самому свойству: это вызовет рекурсию.

## Практика

- Свойство: Создай Battery с автосвойством Energy, установи 25 и выведи.

- Границы: Создай setter, ограничивающий Energy диапазоном 0..100; проверь -1 и 150.


## cs-ex-031 — Создание
Реализуй Battery(int energy) и выведи заряд 60.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var b = new Battery(60); Console.WriteLine(b.Energy);
class Battery { public int Energy { get; } public Battery(int energy) { Energy = energy; } }
```
Ожидаемый вывод:
```text
60
```


## cs-ex-032 — По умолчанию
Добавь конструктор без параметров, делегирующий создание батареи с зарядом 100.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var b = new Battery(); Console.WriteLine(b.Energy);
class Battery { public int Energy { get; } public Battery() : this(100) {} public Battery(int energy) { Energy = energy; } }
```
Ожидаемый вывод:
```text
100
```


# Конструкторы

## Цель
Научиться применять тему «Конструкторы» в небольших программах.

## Архив Горизонта
Мира: Реализуй Battery(int energy) и выведи заряд 60.

## Теория
Конструктор выполняется при new, имеет имя класса и не имеет возвращаемого типа. Он задаёт начальное состояние объекта.

## Пример
```csharp
var b = new Battery(40); Console.WriteLine(b.Energy);
class Battery { public int Energy { get; } public Battery(int energy) { Energy = energy; } }
```

## Типичная ошибка
Если объявлен конструктор с параметрами, не рассчитывай на автоматически созданный конструктор без параметров.

## Практика

- Создание: Реализуй Battery(int energy) и выведи заряд 60.

- По умолчанию: Добавь конструктор без параметров, делегирующий создание батареи с зарядом 100.


## cs-ex-033 — Датчик
Реализуй ISensor.Read, возвращающий 12.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
ISensor s = new Sensor(); Console.WriteLine(s.Read());
interface ISensor { int Read(); }
class Sensor : ISensor { public int Read() => 12; }
```
Ожидаемый вывод:
```text
12
```


## cs-ex-034 — Два датчика
Реализуй два датчика с показаниями 3 и 8 и перебери массив ISensor[].

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
ISensor[] sensors = { new A(), new B() }; foreach (var s in sensors) Console.WriteLine(s.Read());
interface ISensor { int Read(); }
class A : ISensor { public int Read() => 3; }
class B : ISensor { public int Read() => 8; }
```
Ожидаемый вывод:
```text
3
8
```


# Интерфейсы

## Цель
Научиться применять тему «Интерфейсы» в небольших программах.

## Архив Горизонта
Мира: Реализуй ISensor.Read, возвращающий 12.

## Теория
Интерфейс описывает контракт. Классы реализуют его, а вызывающий код может работать с объектами через общий тип.

## Пример
```csharp
ISensor s = new Sensor(); Console.WriteLine(s.Read());
interface ISensor { int Read(); }
class Sensor : ISensor { public int Read() => 7; }
```

## Типичная ошибка
Реализация обычного члена интерфейса должна быть public либо явной.

## Практика

- Датчик: Реализуй ISensor.Read, возвращающий 12.

- Два датчика: Реализуй два датчика с показаниями 3 и 8 и перебери массив ISensor[].


## cs-ex-035 — Разбор
Через int.TryParse выведи число 42 из строки.

Стартовый код:
```csharp
string input = "42";
```
Решение:
```csharp
string input = "42";
if (int.TryParse(input, out int value)) Console.WriteLine(value); else Console.WriteLine("INVALID");
```
Ожидаемый вывод:
```text
42
```


## cs-ex-036 — Ошибка
Перехвати FormatException при int.Parse и выведи INVALID.

Стартовый код:
```csharp
string input = "bad";
```
Решение:
```csharp
string input = "bad";
try { Console.WriteLine(int.Parse(input)); } catch (FormatException) { Console.WriteLine("INVALID"); }
```
Ожидаемый вывод:
```text
INVALID
```


# Исключения

## Цель
Научиться применять тему «Исключения» в небольших программах.

## Архив Горизонта
Мира: Через int.TryParse выведи число 42 из строки.

## Теория
try содержит потенциально ошибочную операцию, catch обрабатывает подходящий тип исключения. Для ожидаемого неверного ввода удобнее TryParse.

## Пример
```csharp
try { Console.WriteLine(int.Parse("bad")); } catch (FormatException) { Console.WriteLine("INVALID"); }
```

## Типичная ошибка
Не скрывай все исключения пустым catch.

## Практика

- Разбор: Через int.TryParse выведи число 42 из строки.

- Ошибка: Перехвати FormatException при int.Parse и выведи INVALID.


## cs-ex-037 — Рабочие модули
Через Where выведи значения больше нуля.

Стартовый код:
```csharp
using System.Linq;
int[] values = { 0, 3, -1, 5 };
```
Решение:
```csharp
using System.Linq;
int[] values = { 0, 3, -1, 5 };
foreach (int v in values.Where(x => x > 0)) Console.WriteLine(v);
```
Ожидаемый вывод:
```text
3
5
```


## cs-ex-038 — Имена
Через Select преобразуй номера в имена M1, M2.

Стартовый код:
```csharp
using System.Linq;
int[] ids = { 1, 2 };
```
Решение:
```csharp
using System.Linq;
int[] ids = { 1, 2 };
foreach (string name in ids.Select(x => $"M{x}")) Console.WriteLine(name);
```
Ожидаемый вывод:
```text
M1
M2
```


# LINQ

## Цель
Научиться применять тему «LINQ» в небольших программах.

## Архив Горизонта
Мира: Через Where выведи значения больше нуля.

## Теория
LINQ позволяет описывать преобразования последовательностей. Where фильтрует, Select преобразует. Многие запросы выполняются при перечислении.

## Пример
```csharp
using System.Linq;
int[] values = { 1, 2, 3 };
foreach (int v in values.Where(x => x > 1)) Console.WriteLine(v);
```

## Типичная ошибка
Where не изменяет исходную коллекцию.

## Практика

- Рабочие модули: Через Where выведи значения больше нуля.

- Имена: Через Select преобразуй номера в имена M1, M2.


## cs-ex-039 — Инвентарь
Создай Inventory с методом Add(int count), игнорирующим отрицательные значения. Проверь 5, -2, 3.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var inv = new Inventory(); inv.Add(5); inv.Add(-2); inv.Add(3); Console.WriteLine(inv.Count);
class Inventory { public int Count { get; private set; } public void Add(int count) { if (count > 0) Count += count; } }
```
Ожидаемый вывод:
```text
8
```


## cs-ex-040 — Отчёт станции
Создай Station с Battery и методом Report(), возвращающим Energy: 75.

Стартовый код:
```csharp
// Твой код
```
Решение:
```csharp
var station = new Station(new Battery(75)); Console.WriteLine(station.Report());
class Battery { public int Energy { get; } public Battery(int energy) { Energy = energy; } }
class Station { private readonly Battery battery; public Station(Battery battery) { this.battery = battery; } public string Report() => $"Energy: {battery.Energy}"; }
```
Ожидаемый вывод:
```text
Energy: 75
```


# Мини-проект: станция

## Цель
Научиться применять тему «Мини-проект: станция» в небольших программах.

## Архив Горизонта
Мира: Создай Inventory с методом Add(int count), игнорирующим отрицательные значения. Проверь 5, -2, 3.

## Теория
Раздели программу на модели состояния и операции. Сначала определи входы, ожидаемый результат и граничные случаи. Композиция позволяет объекту использовать другие объекты.

## Пример
```csharp
var station = new Station(); station.AddEnergy(10); Console.WriteLine(station.Energy);
class Station { public int Energy { get; private set; } public void AddEnergy(int n) { if (n > 0) Energy += n; } }
```

## Типичная ошибка
Не смешивай изменение состояния с выводом: это затрудняет проверку.

## Практика

- Инвентарь: Создай Inventory с методом Add(int count), игнорирующим отрицательные значения. Проверь 5, -2, 3.

- Отчёт станции: Создай Station с Battery и методом Report(), возвращающим Energy: 75.
