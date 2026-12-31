# Как выбрать коллекцию

Коллекций много, а правило выбора одно: посмотри, что с данными будут делать чаще всего.

## Архив Горизонта

В кафе у станции Сэм ведёт заказы. Один список на всё: очередь, меню, постоянные гости. К утру поиск нужного имени занимает больше времени, чем приготовление какао.

## Какой вопрос задают чаще

- Что стоит на месте номер…? — `List<T>`, массив
- Что лежит под этим ключом? — `Dictionary<TKey, TValue>`
- Есть ли уже такое? — `HashSet<T>`
- Кто следующий по порядку прихода? — `Queue<T>`
- Что было последним? — `Stack<T>`
- Всё, но всегда по порядку? — `SortedDictionary`, `SortedSet`

## Порядок, который держится сам

```csharp run
using System.Collections.Generic;

var arrivals = new SortedDictionary<int, string>
{
    [730] = "Harbor",
    [615] = "North"
};
arrivals[645] = "South";

foreach (var pair in arrivals) Console.WriteLine($"{pair.Key} {pair.Value}");

var levels = new SortedSet<int> { 7, 2, 9, 2 };
Console.WriteLine($"{levels.Min}..{levels.Max}");
```

```text output
615 North
645 South
730 Harbor
2..9
```

Отсортированные коллекции ищут медленнее словаря — O(log n), зато всегда готовы к обходу по порядку. Если порядок нужен один раз в конце, проще отсортировать список.

```quiz csi-q-039
Миллион раз спрашивают, есть ли код в наборе, и один раз печатают набор по алфавиту. Что взять?
- [x] `HashSet`, а перед печатью отсортировать
- [ ] `SortedSet`, раз порядок всё-таки нужен
- [ ] `List` и `Contains`
> Частая операция важнее редкой. Одна сортировка стоит меньше, чем миллион более медленных проверок.
```

## Что показывать наружу

Метод может хранить список, а отдавать только просмотр.

```csharp run
using System.Collections.Generic;

var menu = new Menu();
menu.Add("cocoa");
Console.WriteLine(menu.Items.Count);
Console.WriteLine(menu.Items[0]);

class Menu
{
    private readonly List<string> items = new List<string>();
    public IReadOnlyList<string> Items => items;
    public void Add(string item) => items.Add(item);
}
```

```text output
1
cocoa
```

У `IReadOnlyList<T>` нет `Add` и `Clear`. Тип сразу говорит: читай, но не меняй.

## Индексатор расширения

У меню уже есть список позиций. Хочется читать третью позицию как `menu[2]`, но класс меню поставляет другая команда. **Индексатор** задаёт, что происходит при обращении через квадратные скобки. С C# 15 его можно объявить отдельно от класса.

```csharp run
using System.Collections.Generic;

var menu = new Menu(["tea", "coffee", "cocoa"]);
Console.WriteLine(menu[2]);

record Menu(IReadOnlyList<string> Items);

static class MenuAccess
{
    extension(Menu menu)
    {
        public string this[int index] => menu.Items[index];
    }
}
```

```text output
cocoa
```

В блоке `extension(Menu menu)` имя `menu` обозначает объект слева от скобок. В `index` попадает число из скобок. Выражение справа от `=>` передаёт запрос списку. Что произойдёт при `menu[3]`? У списка из трёх элементов последний индекс равен двум. Обращение выйдет за границу, как и при обычном `menu.Items[3]`.

```predict csi-q-040
Что выведет программа?
---
using System.Collections.Generic;
var source = new List<int> { 1 };
IReadOnlyList<int> view = source;
source.Add(2);
Console.WriteLine(view.Count);
= 2
> Это не копия, а тот же список под другим типом. Изменения источника видны.
```

```work
Начинают со списка
В девяти случаях из десяти хватает `List` и `Dictionary`. Остальные коллекции достают, когда замер показал проблему или когда они яснее говорят о задаче. `HashSet` в коде сразу сообщает читателю: повторов тут быть не может.
```

## Что запомнить

- Выбирай по самому частому вопросу к данным.
- Порядок нужен один раз — сортируй, нужен всегда — бери `Sorted…`.
- Наружу отдавай `IReadOnlyList<T>`, а не свой `List<T>`.
