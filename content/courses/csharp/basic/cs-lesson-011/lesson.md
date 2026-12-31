# Методы

Убери повторяющуюся формулу в одно место: метод примет данные, посчитает результат и отдаст его программе.

Методы позволяют вынести расчёт в одно место и вызывать его из разных частей приложения.

## Архив Горизонта

Рен скопировал формулу расхода в три отчёта, и в одном осталась опечатка. По этому отчёту Дельте выдали заряд на дорогу. «Выходит, она не вернулась из-за меня», — тихо говорит он.

## Одна формула — одно место

Робот тратит 15 единиц заряда за час. Запишем расчёт один раз, а затем передадим методу разные числа:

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

`Remaining` — имя метода. `charge` и `hours` — параметры, то есть места для значений, которые приходят при вызове. `return` передаёт вычисленный ответ обратно; на экран его выводит `Console.WriteLine`.

```quiz cs-q-111
В программе есть `int Twice(int x) { return x * 2; }` и строка `Twice(5);`. Что появится на экране?
- [ ] `10`
- [x] ничего
- [ ] ошибка компиляции
> `return` отдаёт значение вызывающему коду, а печатает его только `Console.WriteLine`.
```

## Из чего состоит метод

Разберём запись по частям. Слева направо она отвечает на три вопроса: что вернёт, как зовут, что ему нужно.

```walk
int Remaining(int charge, int hours)
{
    int used = hours * 15;
    return charge - used;
}
---
Тип ответа: метод вернёт целое число
> 1
Имя. Методы называют глаголом или вопросом, с большой буквы
> 1
Параметры: у каждого свой тип и имя
> 1
Тело метода: то, что он делает
> 2-5
Ответ. Здесь метод заканчивается
> 4
```

Объявить метод — ещё не значит выполнить. Код внутри заработает, только когда метод **вызовут** по имени со скобками.

```predict cs-q-363
Что выведет программа?
---
int Twice(int x)
{
    Console.WriteLine("counting");
    return x * 2;
}

Console.WriteLine("start");
Console.WriteLine(Twice(4));
= start
= counting
= 8
> Сначала `start`: объявление само ничего не печатает. При вызове метод напечатал `counting` и вернул 8.
```

```pairs
Соедини слово с его смыслом.
параметр = имя в скобках объявления
аргумент = значение при вызове
return = отдать ответ и закончить
вызов = Remaining(100, 2)
> Параметр — пустая коробка, аргумент — то, что в неё положили.
```

```predict cs-q-364
Порядок аргументов важен. Что выведет программа?
---
int Minus(int a, int b)
{
    return a - b;
}

Console.WriteLine(Minus(10, 3));
Console.WriteLine(Minus(3, 10));
= 7
= -7
> Первый аргумент попадает в первый параметр, второй во второй.
```

```csharp run broken
int Minus(int a, int b)
{
    return a - b;
}

Console.WriteLine(Minus(10));
```

Метод просит два значения, а получил одно. C# заметит это ещё до запуска.

```fill cs-q-365
Метод считает площадь. Что написать после `return`?
---
int Area(int width, int height)
{
    return [[width * height|Area|width, height]];
}

Console.WriteLine(Area(3, 4));
> Возвращают одно значение: результат вычисления.
```

```order
Собери метод, который превращает часы в минуты, и вызови его.
1. int ToMinutes(int hours)
2. {
3. return hours * 60;
4. }
5. Console.WriteLine(ToMinutes(3));
> Объявление, тело, ответ, вызов.
```

## Методы без ответа: void

Не каждый метод что-то вычисляет. Некоторые просто делают дело: печатают, сохраняют, отправляют. Вместо типа у них слово **void**, «пусто».

```csharp run
void PrintHeader(string title)
{
    Console.WriteLine("==============");
    Console.WriteLine(title);
    Console.WriteLine("==============");
}

PrintHeader("Morning");
PrintHeader("Evening");
```

```text output
==============
Morning
==============
==============
Evening
==============
```

Рамку придумали один раз, а использовали дважды. Захочешь другую — поменяешь в одном месте.

```csharp run broken
void Greet(string name)
{
    Console.WriteLine($"Hi, {name}");
}

string text = Greet("Mira");
```

Из `void` ничего не возвращается, поэтому класть в переменную нечего.

```quiz cs-q-366
Чем отличается метод, который **печатает** ответ, от метода, который его **возвращает**?
- [x] Возвращённое значение можно использовать дальше: сложить, сохранить, передать
- [ ] Ничем
- [ ] Печатающий работает быстрее
> Напечатанное видит человек, а программа его уже не возьмёт. Поэтому расчёты возвращают, а печатают в одном месте.
```

```bug
Программа не собирается: сумму двух расходов посчитать нельзя. Что исправить в первую очередь?
---
void Cost(int hours) <-
{
    Console.WriteLine(hours * 15);
}
int total = Cost(2) + Cost(3);
> Метод должен возвращать число: `int Cost(int hours) { return hours * 15; }`.
```

В `void` тоже можно написать `return;`, без значения. Он просто заканчивает метод раньше.

```csharp run
void Launch(int fuel)
{
    if (fuel <= 0)
    {
        Console.WriteLine("No fuel");
        return;
    }
    Console.WriteLine($"Flying with {fuel}");
}

Launch(0);
Launch(30);
```

```text output
No fuel
Flying with 30
```

```predict cs-q-367
Что выведет программа?
---
void Check(int n)
{
    if (n > 5) return;
    Console.WriteLine($"small {n}");
}

Check(3);
Check(8);
Check(5);
= small 3
= small 5
> Восьмёрка закончила метод раньше печати. Пятёрка не больше пяти.
```

## Параметры можно не указывать

Если значение почти всегда одно и то же, запиши его прямо в параметре. Тогда при вызове его можно пропустить.

```csharp run
int Remaining(int charge, int hours, int perHour = 15)
{
    return charge - hours * perHour;
}

Console.WriteLine(Remaining(100, 2));
Console.WriteLine(Remaining(100, 2, 20));
```

```text output
70
60
```

Это **параметр по умолчанию**. Такие всегда стоят последними.

```predict cs-q-368
Что выведет программа?
---
string Label(string name, int level = 1)
{
    return $"{name}:{level}";
}

Console.WriteLine(Label("Bolt"));
Console.WriteLine(Label("Nova", 7));
= Bolt:1
= Nova:7
> В первом вызове уровень не назвали, взялась единица.
```

Когда аргументов много, легко забыть, что значит третье число. Их можно подписать: это **именованные аргументы**.

```csharp run
int Remaining(int charge, int hours, int perHour = 15)
{
    return charge - hours * perHour;
}

Console.WriteLine(Remaining(charge: 90, hours: 3));
Console.WriteLine(Remaining(hours: 3, charge: 90, perHour: 10));
```

```text output
45
60
```

С подписями порядок уже не важен.

```quiz cs-q-369
Какой вызов легче всего понять через год?
- [ ] `Send("Kai", true)`
- [ ] `Send("Kai", true, false, true)`
- [x] `Send(to: "Kai", urgent: true)`
> Голое `true` ничего не говорит. Подпись отвечает на вопрос раньше, чем он возник.
```

```csharp run broken
int Add(int a = 1, int b)
{
    return a + b;
}

Console.WriteLine(Add(2, 3));
```

Необязательный параметр стоит раньше обязательного. Поменяй их местами.

## Один метод передаёт ответ другому

Результат расчёта можно сразу передать следующему методу. Например, `Status` решает, хватает ли заряда:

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

Метод `Status` получает ответ `Remaining` так же, как получил бы число из переменной. У `void` нет возвращаемого значения: такой метод выполняет действие, например меняет данные.

## Своя память у каждого метода

Переменные внутри метода видны только ему. Снаружи их нет, даже если имена совпадают.

```csharp run broken
int Half(int x)
{
    int result = x / 2;
    return result;
}

Half(10);
Console.WriteLine(result);
```

`result` исчезла вместе с концом метода. Ответ нужно забрать самому: `int answer = Half(10);`.

А что с параметром? Метод получает **копию** числа. Портить её можно сколько угодно.

```predict cs-q-370
Что выведет программа?
---
void Spend(int energy)
{
    energy = 0;
}

int energy = 80;
Spend(energy);
Console.WriteLine(energy);
= 80
> Метод обнулил свою копию. Снаружи осталось 80.
```

```quiz cs-q-371
Как правильно изменить `energy` с помощью метода?
- [ ] Вызвать метод дважды
- [x] Вернуть новое значение и положить его: `energy = Spend(energy);`
- [ ] Назвать параметр так же
> Метод отвечает, а решает, куда положить ответ, тот, кто вызвал.
```

С массивом иначе: в параметр копируется **адрес**, и метод меняет тот же самый массив.

```csharp run
void Reset(int[] readings)
{
    readings[0] = 0;
}

int[] week = { 90, 82, 71 };
Reset(week);
Console.WriteLine(week[0]);
```

```text output
0
```

```pairs
Соедини параметр с тем, что получит метод.
int x = копию числа
int[] a = адрес того же массива
string s = текст, который всё равно нельзя изменить
> Если метод портит переданный массив, предупреди об этом его именем: `ResetAll`, `SortInPlace`.
```

```bug
Программа должна вывести 25, а выводит 5. Где забыли результат?
---
int Square(int x)
{
    return x * x;
}
int n = 5;
Square(n); <-
Console.WriteLine(n);
> Ответ метода никуда не положили. Нужно `n = Square(n);`.
```

## Как программа ходит по методам

При вызове программа запоминает место, уходит в метод, а после `return` возвращается обратно. Вызовы складываются стопкой, это **стек вызовов**.

```csharp run
int Inner(int x)
{
    Console.WriteLine($"  inner {x}");
    return x + 1;
}

int Outer(int x)
{
    Console.WriteLine("outer in");
    int y = Inner(x * 10);
    Console.WriteLine("outer out");
    return y;
}

Console.WriteLine(Outer(2));
```

```text output
outer in
  inner 20
outer out
21
```

```order
В каком порядке это случится при вызове `Outer(2)`?
1. Outer начал работу
2. Inner начал работу
3. Inner вернул ответ
4. Outer закончил работу
> Последний вошедший выходит первым. Как стопка тарелок.
```

```predict cs-q-372
Что выведет программа?
---
int A(int x)
{
    return x + 1;
}

int B(int x)
{
    return A(x) * 2;
}

Console.WriteLine(B(3));
Console.WriteLine(A(B(1)));
= 8
= 5
> `B(3)`: `A(3)` = 4, умножили на два — 8. `B(1)` = 4, и `A(4)` = 5.
```

Когда программа падает, она печатает этот стек: сверху место ошибки, ниже те, кто туда привёл.

```text
Unhandled exception. System.DivideByZeroException
   at Average(Int32 sum, Int32 count) in Program.cs:line 3
   at Report(Int32[] data) in Program.cs:line 9
   at Main() in Program.cs:line 14
```

```quiz cs-q-373
С какой строки начать читать такой отчёт?
- [ ] С середины
- [x] С верхней: там случилась ошибка
- [ ] С нижней: там начало программы
> Верхняя говорит «где». Строки ниже говорят «как сюда попали» и помогают найти, кто передал плохие данные.
```

## Если метод не вернул ответ

Метод, который обещает вернуть `int`, должен отдать число на каждом пути. Запусти пример и найди недостающую строку:

```csharp run broken
int Remaining(int charge, int hours)
{
    int result = charge - hours * 15;
}

Console.WriteLine(Remaining(100, 2));
```

```compare csharp
int Twice(int n) => n * 2;
=== python
def twice(n):
    return n * 2
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== javascript
function twice(n) { return n * 2; }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== typescript
function twice(n: number): number { return n * 2; }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== java
static int twice(int n) { return n * 2; }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== cpp
int twice(int n) { return n * 2; }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== c
int twice(int n) { return n * 2; }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== php
function twice(int $n): int { return $n * 2; }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== go
func twice(n int) int { return n * 2 }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== kotlin
fun twice(n: Int): Int = n * 2
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== swift
func twice(_ n: Int) -> Int { return n * 2 }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
=== rust
fn twice(n: i32) -> i32 { n * 2 }
> В C# в сигнатуре указаны типы параметра и результата. Запись `=>` задаёт тело из одного выражения.
```

```work
Предпросмотр не должен отправлять письмо
Человек должен получить письмо с тем же текстом, который виден в окне предпросмотра. Метод `BuildMessage` собирает его и возвращает строку. Отдельный метод `SendMessage` отправляет готовое письмо. Теперь редактор может вызывать первый метод после каждого изменения темы.
+ текст можно проверить в тесте без доступа к почте
- в месте отправки нужно явно передать подготовленный текст
```

## Каждая дорога ведёт к return

C# проверяет все пути. Если хоть на одном метод закончится без ответа, программа не соберётся.

```csharp run broken
string Status(int charge)
{
    if (charge < 30)
    {
        return "LOW";
    }
}

Console.WriteLine(Status(80));
```

При 80 условие не сработает, а дальше пусто. Добавь после `if` строку `return "OK";`.

```predict cs-q-374
Что выведет программа?
---
int Sign(int x)
{
    if (x > 0) return 1;
    if (x < 0) return -1;
    return 0;
}

Console.WriteLine(Sign(-7) + Sign(5) + Sign(0));
= 0
> −1 + 1 + 0.
```

После `return` метод закончен. Всё, что ниже в том же блоке, никогда не выполнится, и C# предупредит об этом.

```quiz cs-q-375
Нужен ли `else` после `if (x > 0) return 1;`?
- [x] Нет: если условие сработало, до следующей строки дело не дойдёт
- [ ] Да, обязательно
- [ ] Да, иначе вернутся два значения
> Без лишних `else` код остаётся ровным.
```

```bug
Метод должен найти первое чётное число, а всегда проверяет только первое. Где ошибка?
---
int FirstEven(int[] a)
{
    foreach (int x in a)
    {
        if (x % 2 == 0) return x;
        return -1; <-
    }
    return -1;
}
> `return` внутри цикла закончил метод на первом же шаге. «Не нашли» можно сказать только **после** цикла.
```

## Коротко: стрелка

Если метод состоит из одного выражения, фигурные скобки и `return` можно заменить стрелкой `=>`.

```csharp run
int Square(int x) => x * x;
bool IsEven(int x) => x % 2 == 0;
void Beep() => Console.WriteLine("beep");

Console.WriteLine(Square(9));
Console.WriteLine(IsEven(7));
Beep();
```

```text output
81
False
beep
```

```pairs
Соедини длинную запись с короткой.
{ return a + b; } = => a + b;
{ return n > 0; } = => n > 0;
{ Console.WriteLine("hi"); } = => Console.WriteLine("hi");
> Смысл не меняется. Стрелку берут, когда всё помещается в одну понятную строку.
```

```predict cs-q-376
Что выведет программа?
---
bool IsNight(int hour) => hour >= 22 || hour < 6;

Console.WriteLine(IsNight(23));
Console.WriteLine(IsNight(12));
= True
= False
> 23 не меньше 22, подходит. В полдень не верно ни то, ни другое.
```

## Одно имя, разные параметры

Методам внутри классов разрешено иметь одно имя, если параметры разные. Это **перегрузка**. Ты уже пользуешься ею каждый день.

```csharp run
Console.WriteLine(5);
Console.WriteLine("five");
Console.WriteLine(true);
Console.WriteLine();
Console.WriteLine(Math.Max(3, 8));
Console.WriteLine(Math.Max(2.5, 1.5));
```

```text output
5
five
True

8
2.5
```

У `WriteLine` больше десятка вариантов: для чисел, текста, `bool`, без аргументов. C# выбирает подходящий по типам.

```csharp run
class Clock
{
    public static int Minutes(int hours) => hours * 60;
    public static int Minutes(int hours, int extra) => hours * 60 + extra;
}

class Program
{
    static void Main()
    {
        Console.WriteLine(Clock.Minutes(2));
        Console.WriteLine(Clock.Minutes(2, 15));
    }
}
```

```text output
120
135
```

```quiz cs-q-377
По чему C# выбирает нужный вариант?
- [ ] По типу ответа
- [x] По числу и типам аргументов
- [ ] По порядку в файле
> Два метода, которые отличаются только типом ответа, C# не разрешит.
```

Методы, которые мы пишем прямо в файле, — **локальные**. У них одно имя может быть только у одного. Про классы и `static` будет отдельный урок.

## Несколько ответов сразу

`return` отдаёт одно значение. Но это значение может быть **кортежем**: парой или тройкой в скобках.

```csharp run
(int min, int max) Range(int[] a)
{
    int min = a[0];
    int max = a[0];
    foreach (int x in a)
    {
        if (x < min) min = x;
        if (x > max) max = x;
    }
    return (min, max);
}

var range = Range([14, 3, 27, 9]);
Console.WriteLine(range.min);
Console.WriteLine(range.max);
```

```text output
3
27
```

Кортеж можно сразу разложить по переменным.

```csharp run
(int, int) Split(int minutes) => (minutes / 60, minutes % 60);

(int hours, int rest) = Split(135);
Console.WriteLine($"{hours}:{rest}");
```

```text output
2:15
```

```predict cs-q-378
Что выведет программа?
---
(int, string) Best() => (7, "Nova");

var (score, name) = Best();
Console.WriteLine($"{name} {score}");
= Nova 7
> Первое значение попало в `score`, второе в `name`.
```

В старом коде вместо кортежа встретишь слово `out`: так устроен `int.TryParse`. Метод возвращает `bool`, а число кладёт в переданную переменную.

```quiz cs-q-379
Когда кортеж уже неудобен?
- [x] Когда значений больше трёх или они нужны в разных местах программы
- [ ] Когда значения разных типов
- [ ] Всегда
> Тогда данным дают имя и делают для них свой тип. До этого осталось три урока.
```

## Метод вызывает сам себя

Метод может вызвать и самого себя, только с задачей поменьше. Это **рекурсия**.

```csharp run
int Factorial(int n)
{
    if (n <= 1) return 1;
    return n * Factorial(n - 1);
}

Console.WriteLine(Factorial(5));
```

```text output
120
```

```walk
Factorial(4)
4 * Factorial(3)
4 * 3 * Factorial(2)
4 * 3 * 2 * Factorial(1)
4 * 3 * 2 * 1
24
---
Задача целиком
> 1
Каждый вызов оставляет себе одно умножение и просит остальное
> 2-4
Самый простой случай отвечает сразу, без нового вызова
> 5
Ответы возвращаются обратно по стопке
> 6
```

```quiz cs-q-380
Что будет без строки `if (n <= 1) return 1;`?
- [ ] Ответ будет 0
- [ ] Ничего не изменится
- [x] Вызовы не закончатся, и программа упадёт с переполнением стека
> Простой случай, на котором вызовы заканчиваются, называют **базовым**. Без него рекурсия вечная.
```

```predict cs-q-381
Что выведет программа?
---
void Count(int n)
{
    if (n == 0) return;
    Console.WriteLine(n);
    Count(n - 1);
}

Count(3);
= 3
= 2
= 1
> Печатаем, потом просим посчитать то, что меньше. На нуле остановка.
```

Обычные повторы проще писать циклом. Рекурсия пригодится там, где внутри вещи лежит такая же вещь: папка в папке, ветка на ветке.

## Как делить программу на методы

Метод стоит завести, когда кусок кода повторяется или когда ему легко дать имя. Сравни: этот код читается как рассказ.

```csharp run
int[] readings = { 90, 82, 71, 55, 31 };

Console.WriteLine($"Average: {Average(readings)}");
Console.WriteLine($"Lost: {Lost(readings)}");
Console.WriteLine($"Verdict: {Verdict(readings[^1])}");

double Average(int[] a)
{
    int sum = 0;
    foreach (int x in a) sum += x;
    return (double)sum / a.Length;
}

int Lost(int[] a) => a[0] - a[^1];

string Verdict(int charge) => charge < 40 ? "bring her home" : "can wait";
```

```text output
Average: 65.8
Lost: 59
Verdict: bring her home
```

Методы стоят внизу, а вызываются сверху. В C# так можно: главное видно сразу, подробности — ниже.

```quiz cs-q-382
Какое имя подойдёт методу, который проверяет заряд и возвращает `bool`?
- [x] `HasEnoughCharge`
- [ ] `Charge`
- [ ] `DoCheck`
> Вызов прочитается сам: `if (HasEnoughCharge(robot))`.
```

```quiz cs-q-383
Метод называется `CalculateAndPrintAndSave`. Что не так?
- [ ] Ничего
- [x] Он делает три дела, их лучше разделить
- [ ] Слишком много больших букв
> Расчёт понадобится и там, где печатать не нужно. Из трёх маленьких методов собрать большой легко, обратно — нет.
```

```quiz cs-q-384
Почему формулу Рена нужно было вынести в метод?
- [x] Исправленная в одном месте, она исправится во всех трёх отчётах
- [ ] Методы считают точнее
- [ ] Иначе отчёты не напечатаются
> Скопированная ошибка живёт столько раз, сколько её копировали.
```

## Что запомнить

- Параметры дают методу входные данные, `return` возвращает результат и заканчивает метод.
- `void` — метод без ответа: он делает, а не вычисляет.
- Метод типа `int` должен вернуть число на каждом пути.
- Число передаётся копией, массив — адресом.
- Одно выражение можно записать стрелкой: `int Square(int x) => x * x;`.
- Несколько значений возвращают кортежем: `return (min, max);`.
- Хорошее имя метода отвечает, что он делает, без слова «и».
