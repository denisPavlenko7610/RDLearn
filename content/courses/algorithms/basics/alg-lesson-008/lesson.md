# Частоты и анаграммы

Сравнить строки посимвольно легко. А как понять, что в двух кодах одни и те же буквы, только в разном порядке?

## Архив Горизонта

Два кода доступа, `listen` и `silent`, открыли один шлюз. Замок сверял не порядок букв, а их набор.

## Считаем, а не ищем

```csharp run
using System.Collections.Generic;

string log = "gate gate pump gate lamp pump";
var counts = new Dictionary<string, int>();
foreach (string word in log.Split(' '))
    counts[word] = counts.GetValueOrDefault(word) + 1;
foreach (var (word, count) in counts)
    Console.WriteLine($"{word}: {count}");
```

```text output
gate: 3
pump: 2
lamp: 1
```

С буквами то же самое. Посмотри, как словарь пополняется за один проход.

```steps letter-counts
text: listen
```

Частота — сколько раз значение встретилось. `GetValueOrDefault` возвращает 0, если ключа ещё нет, поэтому первое появление не нужно обрабатывать отдельно. Один проход, `O(n)`.

## Анаграммы

Анаграммы — строки из одинаковых символов с одинаковыми частотами. Можно отсортировать обе и сравнить, это `O(n log n)`. Подсчёт справится за `O(n)`:

```csharp run
Console.WriteLine(SameLetters("listen", "silent"));
Console.WriteLine(SameLetters("aab", "abb"));

bool SameLetters(string a, string b)
{
    if (a.Length != b.Length) return false;
    int[] counts = new int[26];
    foreach (char c in a) counts[c - 'a']++;
    foreach (char c in b)
        if (--counts[c - 'a'] < 0) return false;
    return true;
}
```

```text output
True
False
```

Символ `char` — это число, поэтому `c - 'a'` даёт номер буквы: 0 для `a`, 25 для `z`. Первая строка увеличивает счётчики, вторая уменьшает. Уход ниже нуля означает букву, которой в первой строке не хватило.

```predict alg-q-083
Что напечатает программа?
---
string a = "aab", b = "abb";
int[] counts = new int[26];
foreach (char c in a) counts[c - 'a']++;
foreach (char c in b) counts[c - 'a']--;
Console.WriteLine($"{counts[0]} {counts[1]}");
= 1 -1
> У `a` осталась одна лишняя буква, у `b` одной не хватило. У анаграмм все счётчики вернулись бы к нулю.
```

```quiz alg-q-084
Почему одного сравнения наборов уникальных букв (`HashSet`) мало?
- [x] `aab` и `abb` состоят из одних и тех же букв, но в разном количестве
- [ ] `HashSet` не умеет хранить `char`
- [ ] Набор помнит порядок, и `listen` не совпадёт с `silent`
> Набор отвечает «есть или нет». Для состава строки важно, сколько раз.
```

## Когда массива мало

```csharp run crash
string code = "gate7";
int[] counts = new int[26];
foreach (char c in code)
    counts[c - 'a']++;
```

Код цифры `7` меньше кода `a`, индекс получился отрицательным. Массив из 26 ячеек годится, только если в данных гарантированно строчные латинские буквы. Для любых символов берут `Dictionary<char, int>`: он чуть медленнее и занимает больше памяти, но не требует знать алфавит.

```pairs
Соедини данные и способ подсчёта.
строчные латинские буквы = массив из 26 счётчиков
оценки от 1 до 5 = массив из 6 счётчиков, нулевой пустует
слова из журнала = словарь со строковым ключом
номера заказов до миллиарда = словарь с числовым ключом
> Массив выгоден, когда ключ — маленькое целое число или легко в него превращается.
```

## Группы анаграмм

Частый вопрос на собеседовании: собрать вместе слова с одинаковым составом. Нужен ключ, одинаковый у всех анаграмм, например отсортированные буквы.

```csharp run
using System.Linq;

string[] codes = { "gate", "lamp", "geat", "palm" };
var groups = codes.GroupBy(code => string.Concat(code.Order()));
foreach (var group in groups)
    Console.WriteLine($"{group.Key}: {string.Join(", ", group)}");
```

```text output
aegt: gate, geat
almp: lamp, palm
```

```compare csharp
foreach (char c in text)
    count[c] = count.GetValueOrDefault(c) + 1;
=== python
count = Counter(text)
> `Counter` из `collections` считает сам. Две анаграммы это `Counter(a) == Counter(b)`.
=== javascript typescript
for (const c of text) count.set(c, (count.get(c) ?? 0) + 1);
> Здесь `count` это `Map`. Готовая группировка есть в `Map.groupBy`.
=== java
count.merge(c, 1, Integer::sum);
> `merge` кладёт единицу или прибавляет её к старому.
=== kotlin
val count = text.groupingBy { it }.eachCount()
> Одна строка на весь подсчёт.
=== c cpp
for (char c : text) ++count[c];
> В `std::map` незнакомый ключ сам появляется с нулём. В C заводят массив на 256 чисел.
=== php
$count = array_count_values(mb_str_split($text));
> `mb_str_split` нужен, чтобы русские буквы не разрезало.
=== go
for _, c := range text { count[c]++ }
> Незнакомый ключ читается как ноль, поэтому хватает `++`.
=== swift
for c in text { count[c, default: 0] += 1 }
> Значение по умолчанию пишут прямо в скобках.
=== rust
for c in text.chars() { *count.entry(c).or_insert(0) += 1; }
> `entry` даёт место для ключа, а звёздочка меняет число в нём.
```

```work
Самые частые ошибки за ночь
Дежурному не нужны сто тысяч строк, ему нужен список: эта ошибка была девять тысяч раз, эта два. Счётчик в словаре и сортировка дают его за секунду. С .NET 9 первую часть пишут одним словом: `CountBy`.
```

## Что запомнить

- Частоты считают за один проход.
- Анаграммы совпадают по частотам, а не по набору букв.
- Массив — для маленького известного алфавита, словарь — для остального.
