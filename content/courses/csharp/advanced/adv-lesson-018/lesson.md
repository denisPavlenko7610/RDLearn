# Свой comparer: согласованный порядок

Одни и те же игроки, одни и те же очки, а порядок на двух станциях разный. Допишем правило до конца.

## Архив Горизонта

Таблица лидеров на двух станциях выводила одних и тех же игроков в разном порядке.

## Два ключа

```csharp run
using System.Collections.Generic;

var players = new List<(string Name, int Score)> { ("Кай", 7), ("Мира", 9), ("Рен", 7) };
players.Sort((a, b) =>
{
    int byScore = b.Score.CompareTo(a.Score);
    return byScore != 0 ? byScore : StringComparer.Ordinal.Compare(a.Name, b.Name);
});
foreach (var player in players)
    Console.WriteLine($"{player.Name} {player.Score}");
```

```text output
Мира 9
Кай 7
Рен 7
```

Сначала очки по убыванию, потом имя. Второй ключ делает порядок определённым при равных очках: `List.Sort` сам не сохраняет исходный порядок равных.

```quiz csa-q-181
Зачем нужен второй ключ сравнения?
- [x] Чтобы равные по очкам шли в определённом порядке
- [ ] Чтобы сортировать быстрее
- [ ] Чтобы сортировка не падала
> Sort не стабилен.
```

## Культура и порядок строк

`StringComparer.Ordinal` сравнивает коды символов и даёт один результат на любой машине. `CurrentCulture` следует правилам языка пользователя и подходит для списков на экране.

```csharp run
var names = new[] { "b", "A", "a" };
Array.Sort(names, StringComparer.Ordinal);
Console.WriteLine(string.Join(",", names));
```

```text output
A,a,b
```

Заглавные буквы имеют меньшие коды и идут раньше строчных.

```quiz csa-q-182
Что выбрать для ключей, которые должны совпадать на всех серверах?
- [x] StringComparer.Ordinal
- [ ] StringComparer.CurrentCulture
- [ ] StringComparer.InvariantCulture
> Культура машины не должна влиять.
```

## Договор comparer

Сравнение должно быть согласованным: если a раньше b, то b позже a, и порядок транзитивен. Вычитание `a - b` может переполниться и нарушить это, поэтому пишут `a.CompareTo(b)`.

```predict csa-q-183
Сравнение вычитанием встретило очень большие числа. Что напечатает программа?
---
int a = int.MaxValue, b = -1;
Console.WriteLine($"{a - b < 0} {a.CompareTo(b) > 0}");
= True True
> `MaxValue − (−1)` не помещается в `int` и становится отрицательным: разность утверждает, что огромное число меньше −1.
```

```work
Файл 10 раньше файла 2
Люди ждут `отчёт 2`, потом `отчёт 10`, а строки сравниваются по буквам. С .NET 10 это умеет сама платформа: `CompareOptions.NumericOrdering`. И для служебных строк, вроде кодов и путей, всегда пишут `StringComparer.Ordinal`: на турецком компьютере правила букв другие.
```

## Что запомнить

- Второй ключ для равных.
- Для машинных ключей — `Ordinal`.
- Сравнивай через `CompareTo`, а не вычитанием.
