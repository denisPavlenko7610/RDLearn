# Тесты: подготовка, действие, проверка

До сих пор задания проверяли твой код. Теперь проверки пишешь ты: программа будет сама убеждаться, что она исправна.

## Архив Горизонта

После каждой правки Кай вручную запускает станцию и смотрит, всё ли на месте. На восьмой раз за ночь он пропустил дверь, которая перестала закрываться.

## Три шага

```csharp run
Spend_ReducesCharge();
Spend_TooMuch_KeepsCharge();

static void Spend_ReducesCharge()
{
    // Подготовка
    var battery = new Battery(50);
    // Действие
    battery.Spend(20);
    // Проверка
    Equal(30, battery.Charge, nameof(Spend_ReducesCharge));
}

static void Spend_TooMuch_KeepsCharge()
{
    var battery = new Battery(10);
    battery.Spend(20);
    Equal(10, battery.Charge, nameof(Spend_TooMuch_KeepsCharge));
}

static void Equal<T>(T expected, T actual, string test) =>
    Console.WriteLine(Equals(expected, actual) ? $"PASS {test}" : $"FAIL {test}: expected {expected}, got {actual}");

class Battery
{
    public int Charge { get; private set; }
    public Battery(int charge) => Charge = charge;
    public void Spend(int energy)
    {
        if (energy <= Charge) Charge -= energy;
    }
}
```

```text output
PASS Spend_ReducesCharge
PASS Spend_TooMuch_KeepsCharge
```

Имя теста говорит, что проверяли и чего ждали. Когда он не пройдёт, половина расследования уже сделана.

```quiz csi-q-081
Тест проверяет пять разных действий подряд и упал. В чём неудобство?
- [ ] Он работает слишком долго
- [x] Непонятно, что именно сломалось, а проверки после упавшей не выполнились
- [ ] Так писать запрещено
> Один тест — одно поведение.
```

## Как это выглядит в проекте

В настоящих проектах запуск и сравнение берёт на себя библиотека, например xUnit. Мысль та же:

```csharp
[Fact]
public void Spend_ReducesCharge()
{
    var battery = new Battery(50);
    battery.Spend(20);
    Assert.Equal(30, battery.Charge);
}
```

`[Fact]` помечает метод как тест, а команда `dotnet test` находит и запускает все. В браузере обойдёмся своим `Equal`.

## Тест должен уметь падать

Проверка, которая никогда не падает, ничего не проверяет. Увидев `PASS`, испорть код на минуту и убедись, что появится `FAIL`.

```predict csi-q-082
Что выведет программа?
---
int Add(int a, int b) => a - b;
string Test(int expected, int actual) => expected == actual ? "PASS" : "FAIL";
Console.WriteLine(Test(5, Add(5, 0)));
Console.WriteLine(Test(5, Add(2, 3)));
= PASS
= FAIL
> Первый тест не заметил ошибки: с нулём сложение и вычитание совпадают. Данные теста важны.
```

```work
Имя теста читают, когда он упал
Красная строка `Test1` не говорит ничего. `Refuses_payment_after_deadline` говорит почти всё. На работе тест чинят чужие люди в спешке, поэтому имя пишут для них. И новый тест сначала смотрят красным: зелёный с рождения мог ничего не проверить.
```

## Что запомнить

- Подготовка, действие, проверка — в этом порядке.
- Один тест проверяет одно поведение и называет его в имени.
- Убедись, что тест падает на сломанном коде.
