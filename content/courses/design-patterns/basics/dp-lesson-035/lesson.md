# Specification: правило отбора как объект

Условие на восемь строк трудно прочитать и невозможно использовать дважды. Дадим каждому правилу имя и научим их складываться.

## Архив Горизонта

Фильтр грузов вырос до восьми строк с тремя уровнями скобок. Опасный груз прошёл мимо проверки: одну скобку закрыли раньше.

## Правило с именем

```csharp run
using System.Linq;

Item[] items = { new("масло", 40, true), new("кабель", 5, false), new("баллон", 5, true) };
var heavy = new Rule<Item>(i => i.Weight > 20);
var dangerous = new Rule<Item>(i => i.Dangerous);

Show("тяжёлые или опасные", heavy.Or(dangerous));
Show("опасные, но лёгкие", dangerous.And(heavy.Not()));

void Show(string title, Rule<Item> rule) =>
    Console.WriteLine($"{title}: {string.Join(", ", items.Where(rule.IsMatch).Select(i => i.Name))}");

record Item(string Name, int Weight, bool Dangerous);

class Rule<T>(Func<T, bool> check)
{
    public bool IsMatch(T value) => check(value);
    public Rule<T> And(Rule<T> other) => new(v => IsMatch(v) && other.IsMatch(v));
    public Rule<T> Or(Rule<T> other) => new(v => IsMatch(v) || other.IsMatch(v));
    public Rule<T> Not() => new(v => !IsMatch(v));
}
```

```text output
тяжёлые или опасные: масло, баллон
опасные, но лёгкие: баллон
```

Specification — объект, который отвечает на вопрос «подходит ли?» и умеет соединяться с другими. Составное правило — тоже правило, поэтому соединять можно сколько угодно.

```diagram
dangerous | опасный груз
heavy | тяжёлый груз

Not() | не тяжёлый

And() | опасный, но лёгкий
  IsMatch(item)

items.Where <actor> | отбирает: баллон
---
heavy -> Not()
dangerous -> And()
Not() -> And()
And() -> items.Where: IsMatch
---
1. heavy > Not(): Правило «тяжёлый» перевернули. Получилось новое правило.
2. Not() > And(): Его соединили…
3. dangerous > And(): …с правилом «опасный».
4. And() > items.Where: Готовое правило отбирает грузы, как любая функция.
> Каждое действие возвращает новое `Rule`, поэтому правила собираются как из кубиков.
```

## Таблица случаев

Логические правила проверяют таблицей: все сочетания и ответ для каждого.

```csharp run
foreach (bool heavy in new[] { false, true })
    foreach (bool dangerous in new[] { false, true })
        Console.WriteLine($"тяжёлый {heavy,-5} опасный {dangerous,-5} -> {dangerous && !heavy}");
```

```text output
тяжёлый False опасный False -> False
тяжёлый False опасный True  -> True
тяжёлый True  опасный False -> False
тяжёлый True  опасный True  -> False
```

Для двух признаков четыре строки, для трёх — восемь. Пропущенный случай сразу бросается в глаза.

```predict dp-q-353
Порядок соединения важен. Что напечатает программа?
---
bool a = true, b = false, c = false;
bool first = a || (b && c);
bool second = (a || b) && c;
Console.WriteLine($"{first} {second}");
= True False
> `a.Or(b.And(c))` и `a.Or(b).And(c)` — разные правила. Цепочка методов читается слева направо, поэтому сложные части лучше сначала назвать.
```

## Правило для базы данных

`Func` нельзя превратить в SQL: это уже скомпилированный код. Чтобы EF Core отфильтровал в базе, правило хранят как `Expression<Func<T, bool>>` — описание условия, которое можно разобрать и перевести.

```quiz dp-q-354
Правило хранится как `Func<Order, bool>`, а заказов в базе миллион. Что произойдёт с `Where(rule.IsMatch)`?
- [x] Программа прочитает из базы все строки и отфильтрует их у себя
- [ ] EF Core сам переведёт функцию в SQL
- [ ] Запрос вернёт пустой результат
> С `Func` вызывается `Where` для коллекций в памяти. Ответ верный, но через сеть проедет весь миллион.
```

Для одного условия, которое нужно в одном месте, хватает лямбды или метода `IsOverdue`. Паттерн полезен, когда правила комбинируют, показывают пользователю или используют и для отбора, и для проверки.

## Что делать с пограничным весом

Груз весит ровно 20 кг и помечен как опасный. Правило heavy требует больше 20 кг. Предскажи результат для «тяжёлый или опасный», затем замени объединение на «и».

```compare aspnet
return Results.Ok(heavy.Or(dangerous).IsMatch(item));
=== express
return res.json(heavy.or(dangerous).isMatch(item));
> Проверка веса даст false. Для объединения через or достаточно второго признака.
=== fastapi
return heavy.or_rule(dangerous).is_match(item)
> Слово or занято в Python, поэтому метод назван or_rule. Он создаёт новое правило, которое ещё предстоит применить к грузу.
=== django
return JsonResponse({"value": heavy.or_rule(dangerous).is_match(item)})
> Замени опасный груз обычным того же веса. Такой тест обнаружит случайную замену строгого сравнения на нестрогое.
=== spring
return ResponseEntity.ok(heavy.or(dangerous).isMatch(item));
> Композицию можно подготовить один раз для всего списка. Внутри цикла останется только вызов isMatch.
```

```work
Кто сказал, что клиент постоянный
В отделе продаж «постоянный» значит пять заказов, в рассылке три, а в отчёте вообще сумма. Пока правило размазано по запросам, об этом никто не знает. Когда у него появляется имя и один файл, начинается разговор, ради которого всё и затевалось.
```

## Что запомнить

- Правило отбора — объект с именем и методом «подходит ли».
- Соединение правил снова даёт правило.
- Для фильтра в базе нужно выражение, а не функция.
