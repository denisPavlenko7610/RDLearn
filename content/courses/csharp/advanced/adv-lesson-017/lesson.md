# yield: ленивый поток событий

Нужны три первых события из тысячи. Метод с `yield` подготовит ровно три.

## Архив Горизонта

Из тысячи событий нужны были три первых, а программа готовила все.

## Код выполняется по требованию

```csharp run
using System.Collections.Generic;

var events = Read();
Console.WriteLine("создано");
foreach (var item in events)
{
    Console.WriteLine($"получено {item}");
    if (item == 2)
        break;
}

static IEnumerable<int> Read()
{
    for (int i = 1; i <= 5; i++)
    {
        Console.WriteLine($"читаю {i}");
        yield return i;
    }
}
```

```text output
создано
читаю 1
получено 1
читаю 2
получено 2
```

Вызов `Read()` ничего не читает. Каждый шаг цикла выполняет метод до следующего `yield return`, а после `break` остальное не готовится.

```quiz csa-q-171
Когда выполняется тело метода с yield?
- [x] При перечислении
- [ ] При вызове метода
- [ ] При компиляции
> Вызов только создаёт итератор.
```

## Бесконечный источник

```csharp run
using System.Collections.Generic;
using System.Linq;

Console.WriteLine(string.Join(",", Ticks().Take(3)));

static IEnumerable<int> Ticks()
{
    int value = 0;
    while (true)
        yield return ++value;
}
```

```text output
1,2,3
```

Бесконечная последовательность безопасна, пока потребитель берёт конечное число элементов. `ToList()` на ней не закончится никогда.

```order csa-q-173
Программа берёт `Ticks().Take(1)`. В каком порядке это происходит?
1. вызван Ticks, тело ещё не выполнялось
2. foreach попросил первый элемент
3. тело дошло до yield return и остановилось
4. элемент получен
5. Take завершил обход, итератор освобождён
> До второго витка `while (true)` дело не доходит.
```

## Очистка при выходе

```csharp run
using System.Collections.Generic;

foreach (var item in Read())
    break;

static IEnumerable<int> Read()
{
    try
    {
        yield return 1;
        yield return 2;
    }
    finally
    {
        Console.WriteLine("закрыто");
    }
}
```

```text output
закрыто
```

`foreach` освобождает итератор, и `finally` выполняется даже при раннем `break`.

```quiz csa-q-172
Выполнится ли finally, если из foreach вышли досрочно?
- [x] Да, foreach освобождает итератор
- [ ] Нет
- [ ] Только после конца последовательности
> Dispose завершает итератор.
```

## Ограничения

Проверки аргументов в методе с `yield` тоже откладываются до первого шага. Их выносят в обычный метод, который возвращает итератор.

```work
Файл на десять гигабайт
Прочитать его в список нельзя, а строка за строкой памяти почти не нужно: `File.ReadLines` отдаёт по одной. Та же идея у выгрузок из базы. Проверяют честно: запускают на большом файле и смотрят, растёт ли память.
```

## Что запомнить

- Тело итератора выполняется по требованию.
- Бесконечный источник ограничивают `Take`.
- `finally` работает и при `break`.
