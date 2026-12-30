# Dictionary: хеш, ключи и скорость поиска

Словарь находит запись среди миллиона почти так же быстро, как среди десяти. Плата за это — требования к ключу.

## Архив Горизонта

Карточку робота положили в словарь, а через минуту словарь ответил, что её нет. Мира просит разобраться, прежде чем кто-нибудь добавит вторую.

## Сначала корзина, потом сравнение

Словарь спрашивает у ключа число — `GetHashCode()` — и по нему сразу идёт в нужную корзину. Внутри корзины ключи сравнивает `Equals`. Посмотрим на вызовы:

```csharp run
using System.Collections.Generic;

var cards = new Dictionary<Code, string>();
cards[new Code("A7")] = "courier";
Console.WriteLine("search");
Console.WriteLine(cards.ContainsKey(new Code("A7")));

class Code : IEquatable<Code>
{
    private readonly string text;
    public Code(string text) => this.text = text;

    public override int GetHashCode()
    {
        Console.WriteLine($"hash {text}");
        return text.Length;
    }

    public bool Equals(Code other)
    {
        Console.WriteLine("equals");
        return other != null && text == other.text;
    }

    public override bool Equals(object other) => Equals(other as Code);
}
```

```text output
hash A7
search
hash A7
equals
True
```

Правило одно: равные ключи обязаны давать одинаковый хеш. Обратное не требуется: разные ключи могут попасть в одну корзину, тогда просто сравнений будет больше.

```quiz csi-q-037
Класс переопределил `Equals`, но оставил `GetHashCode` как был. Чем это кончится?
- [ ] Программа не соберётся
- [x] Словарь, скорее всего, не найдёт равный ключ
- [ ] Поиск замедлится, но сработает
> Равные объекты получат разные хеши, и словарь заглянет не в ту корзину. Компилятор ограничится предупреждением.
```

## Ключ, который изменился

```csharp run
using System.Collections.Generic;

var key = new Place { Row = 1 };
var map = new Dictionary<Place, string> { [key] = "lamp" };

key.Row = 2;
Console.WriteLine(map.ContainsKey(key));
Console.WriteLine(map.Count);

record Place { public int Row { get; set; } }
```

```text output
False
1
```

Запись лежит в корзине со старым хешем, а ищут её по новому. Она не удалена, но найти её нельзя. Ключ должен быть неизменяемым.

## Во что обходится поиск

- `List<T>.Contains` проверяет элементы подряд: вдвое больше данных — вдвое больше работы. Пишут O(n).
- `Dictionary` и `HashSet` идут сразу в корзину: время почти не зависит от размера. Пишут O(1).

```predict csi-q-038
Что выведет программа?
---
using System.Collections.Generic;
var prices = new Dictionary<(string, int), int>();
prices[("lamp", 1)] = 10;
prices[("lamp", 2)] = 18;
prices[("lamp", 1)] = 12;
Console.WriteLine(prices.Count);
Console.WriteLine(prices[("lamp", 1)]);
= 2
= 12
> Кортежи сравниваются по содержимому, поэтому третья строка заменила первую запись.
```

```work
Ключ собирают из данных
Нужно искать по городу и дате сразу? Ключом становится пара `(city, date)`. Склеивать их в строку опасно: `"1" + "12"` и `"11" + "2"` дадут одно и то же. И в ключ никогда не кладут объект, который потом меняется.
```

## Что запомнить

- Равные ключи дают равный хеш.
- Ключ не меняют, пока он в словаре. Для ключей удобны записи и кортежи.
- Поиск в словаре O(1), в списке O(n).
