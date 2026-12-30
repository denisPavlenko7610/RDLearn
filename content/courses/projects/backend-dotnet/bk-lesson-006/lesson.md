# Девяносто девять и девять

Страница состояния покажет число: «99,95% за тридцать дней». Чтобы это число было честным, нужно аккуратно сложить отрезки времени, а в них ошибаются все: на границах, на наложениях и на том, что ещё не закончилось.

## Архив Горизонта

Марк отчитался: «Табло работало сто процентов времени». Вера спросила, как считал. «Смотрел утром и вечером. Работало оба раза».

С тех пор Вера просит показывать не только число, но и то, из чего оно получено.

## Из чего складывается число

Можно посчитать долю удачных проверок: 1437 из 1440. Просто, но нечестно. Во время поломки мы проверяем чаще, раз в двадцать секунд, и плохих проверок становится втрое больше, чем плохого времени. А если Маяк сам лежал час, этих проверок не было вовсе.

Честнее считать **время**. У нас есть инциденты с началом и концом. Доступность — это доля времени, когда инцидента не было. Именно время обещают в договорах: такое обещание называют **SLA** — service level agreement.

```csharp run
foreach (double percent in new[] { 99.0, 99.9, 99.95, 99.99 })
{
    double month = 30 * 24 * 60 * (100 - percent) / 100;
    double year = 365 * 24 * 60 * (100 - percent) / 100;
    Console.WriteLine($"{percent}%: простой {month:F0} мин в месяц, {year / 60:F1} ч в год");
}
```

```text output
99%: простой 432 мин в месяц, 87.6 ч в год
99.9%: простой 43 мин в месяц, 8.8 ч в год
99.95%: простой 22 мин в месяц, 4.4 ч в год
99.99%: простой 4 мин в месяц, 0.9 ч в год
```

Между 99 и 99,99 всего одна единица, а на деле — между «семь часов в месяц» и «четыре минуты». За четыре минуты человек не успеет даже открыть ноутбук, значит, чинить обязана сама система. Поэтому каждая девятка дороже предыдущей.

```quiz bk-q-061
Во время поломки проверки идут втрое чаще. Как это исказит долю удачных проверок?
- [x] Доступность покажется хуже, чем была
- [ ] Лучше, чем была
- [ ] Никак
> Плохое время набрало больше голосов. Поэтому считаем минуты, а не проверки.
```

## Четыре ловушки

Возьмём окно «последние тридцать дней» и несколько инцидентов. Сложить их длины — мало.

1. **Инцидент начался до окна.** Считаем только ту часть, что внутри.
2. **Инцидент ещё идёт.** Конца нет, берём «сейчас».
3. **Два инцидента наложились.** Например, сайт проверяют по двум адресам. Общее время нельзя посчитать дважды.
4. **Сайт добавили вчера.** Тридцати дней истории нет, и показывать «100% за 30 дней» — неправда. Считаем с момента добавления.

```diagram
До окна <step> | хвост отрезаем
Наложились <step> | сливаем в один
Ещё идёт <step> | конец берём «сейчас»
---
До окна -> Наложились
Наложились -> Ещё идёт
> Три инцидента на одной ленте времени. Каждый по-своему портит простую сумму.
```

```predict bk-q-062
Два инцидента: с 10 до 20 минуты и с 15 до 25. Сколько был простой?
---
using System.Linq;

var outages = new (int Start, int End)[] { (10, 20), (15, 25) };
int naive = outages.Sum(o => o.End - o.Start);
int honest = 0, covered = 0;
foreach (var (start, end) in outages.OrderBy(o => o.Start))
{
    int from = Math.Max(start, covered);
    honest += Math.Max(0, end - from);
    covered = Math.Max(covered, end);
}
Console.WriteLine($"{naive} {honest}");
= 20 15
> Пять минут посчитали дважды. Переменная `covered` помнит, докуда лента уже закрашена.
```

## Алгоритм одной краской

Представь ленту времени и кисть. Идём по инцидентам в порядке начала и закрашиваем. Переменная `painted` помнит, докуда уже закрашено. Новый кусок красим с того места, где кончилась краска, и никогда не заходим назад. Наложения исчезают сами.

Это классическая задача «слить отрезки», её дают на собеседованиях каждую неделю. Здесь ты видишь, откуда она берётся в жизни.

```csharp file src/Beacon.Core/Availability.cs
using System.Globalization;

namespace Beacon.Core;

/// <param name="End">Empty while the site is still down.</param>
public readonly record struct Outage(DateTimeOffset Start, DateTimeOffset? End);

/// <summary>Share of time without outages, counted in time and not in checks.</summary>
public static class Availability
{
    /// <summary>Returns null when there is nothing to judge by: the window is empty.</summary>
    public static double? Percent(DateTimeOffset from, DateTimeOffset to, IEnumerable<Outage> outages)
    {
        if (to <= from)
            return null;
        return 100 * (1 - Downtime(from, to, outages) / (to - from));
    }

    public static TimeSpan Downtime(DateTimeOffset from, DateTimeOffset to, IEnumerable<Outage> outages)
    {
        var total = TimeSpan.Zero;
        var painted = from;
        foreach (var outage in outages.OrderBy(outage => outage.Start))
        {
            var start = outage.Start > painted ? outage.Start : painted;
            var end = outage.End is { } known && known < to ? known : to;
            if (end <= start)
                continue;
            total += end - start;
            painted = end;
        }
        return total;
    }

    /// <summary>Never rounds up: 99.996 is not a hundred.</summary>
    public static string Format(double percent) =>
        (Math.Floor(percent * 100) / 100).ToString("0.##", CultureInfo.InvariantCulture) + "%";
}
```

`painted` начинается с `from`, и это решает первую ловушку: всё, что раньше окна, считается уже закрашенным. Конец обрезается по `to`, и это решает вторую: инцидент без конца длится до края окна.

Почему `DateTimeOffset`, а не `DateTime`? Он хранит момент вместе со сдвигом от Гринвича. Сервер в одном поясе, база в другом, человек в третьем, а момент один. `DateTime` без пометки о поясе — это «двенадцать часов где-то», и дважды в год, при переводе часов, он сложится неправильно.

```pairs bk-q-063
Какая строка закрывает какую ловушку?
painted = from = инцидент начался до окна
known < to ? known : to = инцидент ещё идёт
if (end <= start) continue = инцидент целиком спрятан под другим
to <= from даёт null = сайт добавили только что
> У каждой строки есть причина. Если причину не вспомнить, строку или удаляют, или покрывают тестом.
```

## Округление, которое врёт

Сайт лежал минуту из месяца: 99,9977%. Привычное округление до двух знаков покажет «100%», и человек, который видел поломку своими глазами, перестанет верить странице. Поэтому мы округляем **вниз**: сто процентов — только когда простоя не было совсем.

```csharp run
double percent = 100 * (1 - 1.0 / (30 * 24 * 60));

Console.WriteLine($"точно:    {percent:F6}");
Console.WriteLine($"обычно:   {percent:F2}%");
Console.WriteLine($"честно:   {Math.Floor(percent * 100) / 100:F2}%");
```

```text output
точно:    99.997685
обычно:   100.00%
честно:   99.99%
```

Направление округления — это решение, а не мелочь. В деньгах, скидках, лимитах и отчётах спроси себя: в чью пользу я ошибаюсь?

```quiz bk-q-064
Магазин считает комиссию продавца: 10,005 рубля. Куда округлять?
- [ ] Всегда вверх
- [ ] Всегда вниз
- [x] Так, как написано в договоре, и одинаково во всех местах программы
> Технически верны все способы. Ошибка — когда страница округляет вверх, отчёт вниз, а суммы не сходятся.
```

## Сколько можно ломаться

Представь, что ты обещал 99,9% в месяц. Это сорок три минуты простоя. Их называют **бюджетом ошибок**: пока он есть, можно рисковать, выпускать новое, пробовать. Когда потрачен, команда останавливается и чинит надёжность.

Идея полезна тем, что кончается вечный спор «быстрее или надёжнее». Вместо мнений — число.

```csharp run
double promised = 99.9;
double usedMinutes = 31;

double budget = 30 * 24 * 60 * (100 - promised) / 100;
double left = budget - usedMinutes;

Console.WriteLine($"бюджет: {budget:F1} мин, осталось {left:F1}");
Console.WriteLine(left > budget / 2 ? "выпускаем смело"
    : left > 0 ? "осторожно, без больших переделок"
    : "стоп, чиним надёжность");
```

```text output
бюджет: 43.2 мин, осталось 12.2
осторожно, без больших переделок
```

```fill bk-q-065
Обещано 99,9%, простой в этом месяце — сорок минут. Сколько осталось?
---
double budget = 43.2;
double left = budget - [[40|99.9|0.1]];
> Три минуты. Рискованный выпуск лучше перенести на следующий месяц.
```

## Тесты с понятным временем

В тестах о времени главное — чтобы оно читалось. Заведём начало отсчёта и метод `At(минуты)`. Тогда «инцидент с десятой до двадцатой минуты» видно сразу, без дат на полстроки.

```csharp file tests/Beacon.Tests/AvailabilityTests.cs
using Beacon.Core;

namespace Beacon.Tests;

public sealed class AvailabilityTests
{
    private static readonly DateTimeOffset Noon = new(2032, 6, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Without_outages_it_is_a_hundred() => Assert.Equal(100, Availability.Percent(At(0), At(100), []));

    [Fact]
    public void An_outage_takes_its_share_of_time() => Assert.Equal(90, Percent(Down(10, 20)));

    [Fact]
    public void Only_the_part_inside_the_window_counts() => Assert.Equal(90, Percent(Down(-50, 10)));

    [Fact]
    public void An_open_outage_lasts_until_the_end_of_the_window() => Assert.Equal(75, Percent(Down(75, null)));

    [Fact]
    public void Common_time_of_two_outages_counts_once() => Assert.Equal(85, Percent(Down(15, 25), Down(10, 20)));

    [Fact]
    public void An_outage_inside_another_one_adds_nothing() => Assert.Equal(50, Percent(Down(10, 60), Down(20, 30)));

    [Fact]
    public void A_site_without_history_has_no_number() => Assert.Null(Availability.Percent(At(0), At(0), []));

    [Theory]
    [InlineData(100, "100%")]
    [InlineData(99.9977, "99.99%")]
    [InlineData(99.5, "99.5%")]
    public void The_number_is_never_rounded_up(double percent, string expected) =>
        Assert.Equal(expected, Availability.Format(percent));

    private static double Percent(params Outage[] outages) =>
        Math.Round(Availability.Percent(At(0), At(100), outages)!.Value, 6);

    private static Outage Down(int start, int? end) => new(At(start), end is { } minute ? At(minute) : null);

    private static DateTimeOffset At(int minute) => Noon.AddMinutes(minute);
}
```

Окно в сто минут выбрано нарочно: минуты сразу становятся процентами, и ожидаемый ответ проверяется в уме. Хороший тест не заставляет брать калькулятор.

Округление в `Percent` спрятано по делу: дробные числа считаются с крошечной погрешностью, и `0.9 * 100` может дать `90.00000000000001`. Мы сравниваем с точностью до миллионных, и этого достаточно.

```bug bk-q-066
Один из тестов ничего не доказывает. Какая строка лишняя?
---
Assert.Equal(90, Percent(Down(10, 20)));
Assert.Equal(75, Percent(Down(75, null)));
Assert.Equal(Percent(Down(10, 20)), Percent(Down(10, 20)));  <-
Assert.Equal(85, Percent(Down(15, 25), Down(10, 20)));
> Метод сравнили с самим собой. Такой тест пройдёт при любой ошибке.
```

## Правила готовы

Три файла правил — и ни одной ссылки на базу или сеть. Запусти тесты: их десятки, а время меряется долями секунды. Теперь можно строить вокруг них всё остальное, и если что-то сломается, ты сразу узнаешь, правило это или обвязка.

```bash
dotnet test
git add .
git commit -m "Add the rules: address, alert, availability"
```

```quiz bk-q-067
Что показать на собеседовании из этих трёх уроков?
- [ ] Количество классов
- [x] Автомат тревоги с тестами-историями и объяснение, почему правила отделены от базы
- [ ] Все `using`
> Один файл, который ты можешь объяснить до последней строки, сильнее целого репозитория «в общих чертах».
```

## В реальной разработке

```work
Число, под которым подписываются
Когда доступность записана в договоре, от неё зависят деньги: за каждую потерянную десятую возвращают часть оплаты. Поэтому рядом с числом всегда пишут, как оно посчитано: по времени или по запросам, входят ли плановые работы, из какой точки проверяли. Одно и то же «99,9» у двух компаний может означать разное.
> Увидев красивую цифру, спроси, чем её мерили.
```

## Что запомнить

- Доступность считают по времени, а не по числу проверок.
- Отрезки обрезай по окну, сливай наложения и не забывай про тот, что ещё идёт.
- Моменты храни в `DateTimeOffset`.
- Округление — это решение: спроси, в чью пользу ошибка.
- Бюджет ошибок превращает спор «быстрее или надёжнее» в число.
- В тестах о времени заведи простое начало отсчёта, чтобы ответ проверялся в уме.
