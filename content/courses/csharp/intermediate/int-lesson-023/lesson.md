# Замыкания: что запоминает лямбда

Лямбда видит переменные вокруг себя. Она запоминает не значение, а саму переменную, и отсюда берутся самые странные ошибки.

## Архив Горизонта

На пульте три кнопки: первый, второй и третий шлюз. Любая из них открывает четвёртый, которого нет. Рен дважды проверил провода.

## Общая переменная

```csharp run
int charge = 10;
Func<int> read = () => charge;

charge = 80;
Console.WriteLine(read());

Action drain = () => charge -= 30;
drain();
Console.WriteLine(charge);
```

```text output
80
50
```

`read` вернула 80, а не 10. Лямбда и остальной код работают с одной переменной, и изменения видны в обе стороны. Это называют замыканием.

## Три кнопки и один счётчик

```csharp run
using System.Collections.Generic;

var buttons = new List<Action>();
for (int i = 1; i <= 3; i++)
{
    buttons.Add(() => Console.WriteLine($"gate {i}"));
}
foreach (Action press in buttons) press();
```

```text output
gate 4
gate 4
gate 4
```

У цикла `for` одна переменная `i` на все повторы. К моменту нажатия она уже равна 4. Нужна своя копия на каждом шаге: `int number = i;` внутри тела. В `foreach` переменная на каждом шаге новая, и там такой беды нет.

```quiz csi-q-045
Почему копия `int number = i;` помогает, если её объявить внутри цикла, и не помогает снаружи?
- [x] Внутри на каждом шаге создаётся новая переменная
- [ ] Внутри цикла числа копируются, а снаружи нет
- [ ] Снаружи объявить её нельзя
> Замыкание держит переменную. Снаружи она была бы снова одна на всех.
```

## Память между вызовами

```csharp run
Func<int> north = Counter();
Func<int> south = Counter();

Console.WriteLine(north());
Console.WriteLine(north());
Console.WriteLine(south());

static Func<int> Counter()
{
    int count = 0;
    return () => ++count;
}
```

```text output
1
2
1
```

Метод закончился, а `count` живёт, пока жива лямбда. У каждого вызова `Counter()` он свой.

```predict csi-q-046
Что выведет программа?
---
int limit = 5;
Func<int, bool> check = value => value > limit;
limit = 100;
Console.WriteLine(check(50));
= False
> Проверка смотрит на `limit` в момент вызова, а там уже 100.
```

## Что запомнить

- Замыкание держит переменную, а не её значение.
- Для кнопок в `for` делай копию внутри тела цикла.
- Каждый вызов метода создаёт новую память для своих лямбд.
