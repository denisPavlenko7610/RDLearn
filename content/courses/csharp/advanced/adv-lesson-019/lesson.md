# Отложенное выполнение: два прохода

Запрос LINQ — рецепт, а не блюдо. Каждый, кто просит результат, готовит заново.

## Архив Горизонта

Отчёт посчитал показания, а потом перечитал датчик ещё раз и получил другие числа.

## Запрос — это рецепт

```csharp run
using System.Collections.Generic;
using System.Linq;

int reads = 0;
var warm = Sensor().Where(x => x > 2);
Console.WriteLine(warm.Count());
Console.WriteLine(warm.Sum());
Console.WriteLine(reads);

IEnumerable<int> Sensor()
{
    for (int i = 1; i <= 5; i++)
    {
        reads++;
        yield return i;
    }
}
```

```text output
3
12
10
```

`Where` не выполняется, пока результат не перечисляют. `Count` и `Sum` прошли источник дважды.

```quiz csa-q-191
Сколько раз выполнится запрос при Count() и затем Sum()?
- [x] Два
- [ ] Один
- [ ] Ни разу
> Каждое перечисление повторяет работу.
```

## Сохранить результат

```csharp run
using System.Linq;

var source = new[] { 1, 2, 3 };
var lazy = source.Select(x => x * 10);
var saved = lazy.ToArray();
source[0] = 9;
Console.WriteLine(lazy.First());
Console.WriteLine(saved[0]);
```

```text output
90
10
```

`lazy` читает источник заново и видит изменение, `saved` — снимок.

```bug csa-q-193
Проверка датчика выполняется дважды для каждого показания. Какая строка запускает второй проход?
---
var good = readings.Where(IsValidSlow);
if (good.Any())
    foreach (int value in good) <-
        Console.WriteLine(value);
> `Any` прошёл до первого подходящего, а `foreach` начал обход сначала. `var good = readings.Where(IsValidSlow).ToList();` выполнит проверки один раз.
```

## Ресурсы в итераторе

Если итератор открывает файл или соединение, каждое перечисление открывает его заново. Возвращай `ToList()`, когда результат нужен несколько раз или ресурс не должен жить дольше метода.

```quiz csa-q-192
Что вернуть из метода, чей источник нельзя читать дважды?
- [x] Уже прочитанный список
- [ ] Отложенный запрос
- [ ] null
> Снимок не зависит от источника.
```

## Ограничения

`ToList` держит все элементы в памяти. Для огромного потока лучше один проход с накоплением нужных значений.

## Что запомнить

- Запрос выполняется при перечислении.
- Два перечисления — две работы.
- Снимок делают `ToList` или `ToArray`.
