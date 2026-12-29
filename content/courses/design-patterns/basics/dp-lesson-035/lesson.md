# Specification

Ты научишься собирать правила отбора из маленьких проверок.

## Архив Горизонта

Фильтр грузов вырос в одно условие на восемь строк, и никто не мог сказать, что он пропускает.

## Правило как объект

```csharp run
var cheap = new Spec<Item>(item => item.Price < 100);
var fragile = new Spec<Item>(item => item.Fragile);
var rule = cheap.And(fragile.Not());

Item[] items = { new("ваза", 50, true), new("трос", 40, false), new("реактор", 900, false) };
foreach (var item in items)
    if (rule.Matches(item))
        Console.WriteLine(item.Name);

record Item(string Name, int Price, bool Fragile);

class Spec<T>(Func<T, bool> test)
{
    public bool Matches(T value) => test(value);
    public Spec<T> And(Spec<T> other) => new(value => Matches(value) && other.Matches(value));
    public Spec<T> Or(Spec<T> other) => new(value => Matches(value) || other.Matches(value));
    public Spec<T> Not() => new(value => !Matches(value));
}
```

```text output
трос
```

Каждую часть правила можно проверить отдельно, а затем комбинацию — таблицей случаев.

```quiz dp-q-351
Что даёт And у спецификаций?
- [x] Новое правило из двух
- [ ] Изменение первого правила
- [ ] Сортировку списка
> Исходные правила остаются прежними.
```

## Компромисс

Если правило одно и не переиспользуется, обычная лямбда в `Where` проще. Учти, что такие объекты с делегатами не переводятся в SQL: для запросов к базе нужны деревья выражений.

```quiz dp-q-352
Что проверяют для комбинации правил?
- [x] Таблицу случаев с истиной и ложью
- [ ] Только один пример
- [ ] Ничего, компилятор проверит
> Комбинации легко ошибаются на границах.
```

```text
cheap AND NOT fragile
```

## Что запомнить

- Правило — объект с именем.
- Комбинации строят новое правило.
- Проверяют таблицей случаев.
