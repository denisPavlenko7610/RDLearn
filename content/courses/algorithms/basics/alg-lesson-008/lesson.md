# Строки: частоты и анаграммы

Ты научишься считать символы и сравнивать строки без сортировки.

## Архив Горизонта

Позывные кораблей путались: два набора букв считали разными из-за порядка.

## Частоты

```csharp run
using System.Collections.Generic;

var counts = new Dictionary<char, int>();
foreach (char c in "горизонт")
    counts[c] = counts.GetValueOrDefault(c) + 1;
Console.WriteLine(counts['о']);
Console.WriteLine(counts.Count);
```

```text output
2
7
```

## Анаграммы

Две строки — анаграммы, если у них одинаковые частоты. Для фиксированного алфавита хватает массива.

```csharp run
static bool IsAnagram(string a, string b)
{
    if (a.Length != b.Length) return false;
    var counts = new int[26];
    foreach (char c in a) counts[c - 'a']++;
    foreach (char c in b)
        if (--counts[c - 'a'] < 0) return false;
    return true;
}

Console.WriteLine(IsAnagram("listen", "silent"));
Console.WriteLine(IsAnagram("aab", "abb"));
```

```text output
True
False
```

Этот вариант работает только для латинских строчных букв. Для произвольного текста нужен словарь и решение о регистре и пробелах.

```quiz alg-q-081
Почему сначала сравнивают длины?
- [x] Разная длина сразу исключает анаграмму
- [ ] Чтобы не было переполнения
- [ ] Так требует компилятор
> Быстрый отказ без подсчёта.
```

```quiz alg-q-082
Что может выйти за массив на 26 ячеек?
- [x] Кириллица или заглавные буквы
- [ ] Повторяющаяся буква
- [ ] Короткое слово
> Индекс c - 'a' окажется вне диапазона.
```

## Что запомнить

- Частоты — словарь или массив.
- Контракт алфавита объявляют явно.
- O(n) времени.
