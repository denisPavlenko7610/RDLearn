# HashSet: было или не было

Иногда значение по ключу не нужно, важен только сам ключ. Для такого случая есть множество.

## Архив Горизонта

Иона сверяет каталог с описью после ремонта. Для каждой из трёхсот книг она заново просматривает вторую опись целиком: девяносто тысяч взглядов.

## Одна операция — два ответа

```csharp run
using System.Collections.Generic;

var seen = new HashSet<string>();
Console.WriteLine(seen.Add("атлас"));
Console.WriteLine(seen.Add("атлас"));
Console.WriteLine($"{seen.Count} {seen.Contains("роман")}");
```

```text output
True
False
1 False
```

```steps unique
data: 7 3 9 3 7
```

`Add` возвращает `true`, только если такого элемента ещё не было. Поэтому отдельная проверка `Contains` перед `Add` лишняя.

```fill alg-q-171
Какое условие оставит только первые появления?
---
var seen = new HashSet<int>();
foreach (int id in ids)
    if ([[seen.Add(id)|!seen.Add(id)|seen.Contains(id)]])
        unique.Add(id);
> `!seen.Add(id)` оставило бы, наоборот, только повторы. А `Contains` без добавления всегда отвечает `false`.
```

## Действия с наборами

```csharp run
using System.Collections.Generic;

int[] catalog = { 7, 3, 9, 3 };
int[] found = { 3, 5, 7 };

var both = new HashSet<int>(catalog);
both.IntersectWith(found);
var lost = new HashSet<int>(catalog);
lost.ExceptWith(found);
var all = new HashSet<int>(catalog);
all.UnionWith(found);

Console.WriteLine($"в обоих: {Text(both)}");
Console.WriteLine($"пропали: {Text(lost)}");
Console.WriteLine($"всего: {Text(all)}");

string Text(IEnumerable<int> items)
{
    var list = new List<int>(items);
    list.Sort();
    return string.Join(" ", list);
}
```

```text output
в обоих: 3 7
пропали: 9
всего: 3 5 7 9
```

Эти методы меняют множество, у которого вызваны. Поэтому для каждого вопроса здесь создана своя копия. А перед выводом элементы отсортированы: порядок обхода множества не обещан.

```predict alg-q-172
Множества можно и сравнивать. Что ответит программа?
---
using System.Collections.Generic;

var a = new HashSet<int> { 1, 2, 2, 3 };
int[] b = { 3, 1, 2 };
Console.WriteLine(a.SetEquals(b));
Console.WriteLine(a.IsSubsetOf(new[] { 1, 2 }));
Console.WriteLine(a.Overlaps(new[] { 9, 3 }));
= True
= False
= True
> Порядок и повторы не важны, сравнивается состав. Подмножеством `{1, 2}` набор не является: мешает тройка.
```

## Сколько это стоит

Для пересечения берут меньший набор, кладут его в множество и проходят по большему. Время `O(n + m)`, память — по размеру меньшего. Вложенный перебор стоил бы `O(n · m)`.

```quiz alg-q-173
Два списка уже отсортированы. Нужно ли для пересечения множество?
- [x] Нет: два указателя найдут общее за `O(n + m)` без лишней памяти
- [ ] Да, иначе получится `O(n · m)`
- [ ] Да, множество быстрее, потому что само сортирует
> Сдвигают указатель на меньший элемент, при равенстве записывают общий. Порядок в данных — это готовая работа, её стоит использовать.
```

```pairs
Соедини цель и действие.
убрать повторы = new HashSet<T>(list)
проверить, не было ли такого раньше = результат Add
найти, чего не хватает во втором списке = ExceptWith
узнать, что наборы совпали без учёта порядка = SetEquals
> Каждое действие проходит по данным один раз.
```

```compare csharp
if (!seen.Add(name))
    Console.WriteLine("повтор");
=== python
if name in seen:
    print("повтор")
seen.add(name)
> `add` ничего не возвращает, поэтому сначала спрашивают.
=== javascript typescript
if (seen.has(name)) console.log('повтор');
seen.add(name);
> `add` возвращает само множество. `union` и `intersection` появились в 2024 году.
=== java kotlin
if (!seen.add(name)) System.out.println("повтор");
> Ответ тот же: `false`, если уже был.
=== c cpp
if (!seen.insert(name).second) std::cout << "повтор";
> `insert` возвращает пару: где лежит и новый ли. В C множества нет.
=== php
if (isset($seen[$name])) echo "повтор";
$seen[$name] = true;
> Множеством служат ключи массива.
=== go
if seen[name] { fmt.Println("повтор") }
seen[name] = true
> Множеством служит `map[string]bool`.
=== swift
if !seen.insert(name).inserted { print("повтор") }
> Ответ лежит в поле с именем.
=== rust
if !seen.insert(name) { println!("повтор"); }
> Тоже `false`, если уже был.
```

```work
Уже обработали
Сообщение из очереди может прийти дважды. Работник помнит номера, которые видел, и второе пропускает. Набор растёт, поэтому старые номера забывают через сутки. Когда их миллиарды, берут **фильтр Блума**: он занимает мало места и изредка ошибается.
```

## Что запомнить

- `Add` сам сообщает, новый ли элемент.
- Пересечение через множество — `O(n + m)`, перебором — `O(n · m)`.
- Порядок обхода не обещан: для вывода его задают отдельно.
