# OCP: расширять, не переписывая

Ты научишься добавлять новое правило, не меняя проверенный код.

## Архив Горизонта

Каждая новая скидка заставляла заново проверять весь расчёт.

## Растущий switch

```csharp run
Console.WriteLine(Price(200, "partner"));

static int Price(int amount, string kind) => kind switch
{
    "partner" => amount - amount / 10,
    "bulk" => amount - 30,
    _ => amount
};
```

```text output
180
```

Пока скидок две, `switch` — хорошее решение. Если их добавляют часто, каждый раз правят проверенный метод.

## Правила как объекты

```csharp run
using System.Collections.Generic;

var rules = new List<IDiscount> { new Partner(), new Bulk() };
int price = 200;
foreach (var rule in rules)
    price = rule.Apply(price);
Console.WriteLine(price);

interface IDiscount
{
    int Apply(int price);
}

class Partner : IDiscount
{
    public int Apply(int price) => price - price / 10;
}

class Bulk : IDiscount
{
    public int Apply(int price) => price >= 150 ? price - 30 : price;
}
```

```text output
150
```

Новое правило — новый класс, старые не меняются. Порядок применения стал частью договора: здесь сначала процент, потом фиксированная сумма.

```quiz dp-q-031
Что значит OCP?
- [x] Расширять поведение, не меняя проверенный код
- [ ] Не менять код никогда
- [ ] Писать только интерфейсы
> Новое добавляют рядом.
```

```text
Расчёт → IDiscount ← Partner, Bulk
```

## Компромисс

Интерфейс и классы ради двух вечных вариантов — лишнее. Вводите точку расширения там, где изменения уже происходят.

```quiz dp-q-032
Когда switch лучше набора классов?
- [x] Вариантов мало и они не меняются
- [ ] Варианты добавляют каждую неделю
- [ ] Разные команды пишут правила
> Простое решение проще читать.
```

## Что запомнить

- Расширение добавляет код, а не переписывает.
- Порядок правил — часть договора.
- Не строй расширяемость впрок.
