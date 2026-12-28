# LINQ: Where и Select

Собери сводку по роботам короче: выбери подходящие заряды, преобразуй значения и отсортируй результат.

LINQ помогает выбрать и отсортировать нужные записи, например показать незавершённые заказы по дате.

## Архив Горизонта

Иона каждое утро собирает сводку по роботам, и каждый вопрос — новый цикл на десять строк. До рассвета нужны ответы сразу на все.

## Сначала знакомый цикл

Оставим в отдельном списке только роботов с зарядом не меньше 50 и посчитаем их:

```csharp run
using System.Collections.Generic;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = new List<int>();

foreach (int charge in charges)
{
    if (charge >= 50)
    {
        ready.Add(charge);
    }
}

Console.WriteLine(ready.Count);
```

```text output
2
```

## Выбери и преобразуй

LINQ — набор методов C# для отбора и преобразования данных. `using System.Linq;` подключает эти методы:

```csharp run
using System.Collections.Generic;
using System.Linq;

int[] charges = { 15, 80, 5, 60 };
List<int> ready = charges.Where(charge => charge >= 50).ToList();

Console.WriteLine(charges.Count(charge => charge >= 50));
Console.WriteLine(charges.Max());

foreach (int charge in ready.OrderBy(charge => charge))
{
    Console.WriteLine(charge);
}

foreach (string label in charges.Select(charge => $"{charge}%"))
{
    Console.WriteLine(label);
}
```

```text output
2
80
60
80
15%
80%
5%
60%
```

Лямбда `charge => charge >= 50` можно прочитать так: «для каждого заряда проверь, не меньше ли он 50». `Where` выбирает, `Select` преобразует, `OrderBy` сортирует, `Max` находит наибольшее число, `Count` считает элементы, подходящие под условие, а `ToList` собирает новый список.

```quiz cs-q-119
Что станет с массивом `charges` после `charges.Where(charge => charge >= 50)`?
- [ ] В массиве останутся два числа
- [x] Ничего не изменится
- [ ] Массив опустеет
> `Where` возвращает результат отбора, а исходный массив не меняет.
```

## Подключи инструменты

Если забыть `using System.Linq;`, компилятор не найдёт методы LINQ. Запусти пример и добавь нужную строку:

```csharp run broken
int[] charges = { 15, 80, 5, 60 };

Console.WriteLine(charges.Where(charge => charge >= 50).Count());
```

## Что запомнить

- `Where` отбирает элементы по условию, а `Select` создаёт из каждого новое значение.
- `OrderBy`, `Max` и `Count` отвечают на вопросы о результате; `ToList` сохраняет его в списке.
- LINQ не изменяет исходный массив.
