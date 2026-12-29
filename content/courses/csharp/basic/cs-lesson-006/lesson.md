# Условный оператор if/else

До сих пор программа шла по одной дороге. Теперь на ней появятся развилки.

Условия выбирают действие: например, открыть игровую дверь, если найден ключ, или оставить её закрытой.

## Архив Горизонта

Станция ночью греет пустые отсеки и гасит свет там, где работают люди. «Она не выбирает, она просто выполняет», — объясняет Рен. Пора научить её выбирать.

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

## Что запомнить

- `if` выбирает дорогу по значению `true` или `false`.
- В цепочке `else if` побеждает первое подходящее условие.
- После `if (...)` точка с запятой не нужна.
