# Словарь: ответ по ключу

Во многих медленных программах спрятан один и тот же вопрос: «встречалось ли мне уже такое значение?». Словарь отвечает на него за постоянное время.

## Архив Горизонта

На полке сорок посылок, а лифт берёт ровно 50 килограммов. Тимур ищет пару, которая даст этот вес, и для каждой коробки заново обходит всю полку.

## Два способа спросить

```csharp run
using System.Collections.Generic;

var weights = new Dictionary<string, int>
{
    ["лампа"] = 3,
    ["насос"] = 18
};

if (weights.TryGetValue("насос", out int weight))
    Console.WriteLine($"насос: {weight}");
Console.WriteLine(weights.TryGetValue("клапан", out _));
Console.WriteLine(weights.GetValueOrDefault("клапан"));
```

```text output
насос: 18
False
0
```

`weights["клапан"]` для отсутствующего ключа выбросит `KeyNotFoundException`. `TryGetValue` ищет один раз и сразу отвечает и «есть ли», и «какое значение».

```quiz alg-q-161
Чем плоха пара `if (d.ContainsKey(k)) x = d[k];`?
- [x] Ключ ищут дважды: сначала для проверки, потом для чтения
- [ ] `ContainsKey` просматривает весь словарь
- [ ] Между строками словарь меняет порядок
> Ошибки здесь нет, просто работа сделана дважды. `TryGetValue` обходится одним поиском.
```

## Пара с нужной суммой

Перебор всех пар — `O(n²)`. Посмотрим на задачу иначе. Для веса 18 нужна не «какая-нибудь» коробка, а ровно 32. Осталось спросить, видели ли её раньше.

```csharp run
using System.Collections.Generic;

int[] weights = { 18, 25, 7, 32, 40 };
int target = 50;
var seen = new Dictionary<int, int>();

for (int i = 0; i < weights.Length; i++)
{
    int need = target - weights[i];
    Console.WriteLine($"вес {weights[i]}, нужен {need}");
    if (seen.TryGetValue(need, out int j))
    {
        Console.WriteLine($"пара: {j} и {i}");
        break;
    }
    seen[weights[i]] = i;
}
```

```text output
вес 18, нужен 32
вес 25, нужен 25
вес 7, нужен 43
вес 32, нужен 18
пара: 0 и 3
```

```steps pair-sum
data: 18 25 7 32 40
target: 50
```

Инвариант: перед шагом `i` в словаре лежат все веса с индексами меньше `i`. Время в среднем `O(n)`, память `O(n)`.

```bug alg-q-162
Нужна сумма 50, в полке одна коробка весом 25. Программа отвечает «пара: 0 и 0». Какая строка стоит не на месте?
---
for (int i = 0; i < weights.Length; i++)
{
    seen[weights[i]] = i; <-
    if (seen.TryGetValue(target - weights[i], out int j))
        Console.WriteLine($"пара: {j} и {i}");
}
> Коробку записали до поиска, и она нашла саму себя. Сначала ищут среди прошлых, потом добавляют текущую.
```

## Цена и оговорки

Поиск, добавление и удаление стоят `O(1)` в среднем. В худшем случае, когда все ключи попали в одно место, будет `O(n)`: почему так бывает, покажет урок о хеш-функциях.

```pairs
Соедини вопрос и структуру.
какое значение у этого ключа? = Dictionary
встречалось ли это значение? = HashSet
какой ключ самый маленький? = SortedDictionary или сортировка
что лежит под номером 5? = массив или List
> Словарь не хранит порядок. Если нужен порядок по ключу, его придётся создать отдельно.
```

```fill alg-q-163
Группируем посылки по районам. Как получить список района, создав его при первом обращении?
---
if (!groups.TryGetValue(district, out var list))
    [[groups[district] = list = new List<string>()|list = new List<string>()|groups.Add(district, null)]];
list.Add(parcel);
> Во втором варианте список создан, но в словарь не попал: следующая посылка его не найдёт.
```

```compare csharp
if (seen.TryGetValue(need, out int index))
    Console.WriteLine(index);
=== python
if need in seen:
    print(seen[need])
> Или `seen.get(need)`, он вернёт `None`.
=== javascript typescript
if (seen.has(need)) console.log(seen.get(need));
> Берут `Map`: у обычного объекта все ключи превращаются в строки.
=== java
Integer index = seen.get(need);
if (index != null) System.out.println(index);
> Нет ключа, вернётся `null`.
=== kotlin
seen[need]?.let { println(it) }
> Чтение по ключу даёт значение, которого может не быть.
=== c cpp
if (auto it = seen.find(need); it != seen.end()) std::cout << it->second;
> `seen[need]` для чтения опасно: незнакомый ключ добавится сам. В C словаря в стандарте нет.
=== php
if (isset($seen[$need])) echo $seen[$need];
> `isset` ответит «нет» и тогда, когда по ключу лежит `null`.
=== go
if index, ok := seen[need]; ok { fmt.Println(index) }
> Второе значение говорит, был ли ключ.
=== swift rust
if let index = seen[need] { print(index) }
> В Rust: `if let Some(index) = seen.get(&need)`.
```

```work
Первое ускорение, которое пробуют
Медленный отчёт чаще всего чинят так: внутренний цикл поиска меняют на словарь, собранный заранее. Две строки кода, и вместо минуты секунда. На собеседованиях эта же идея решает добрую треть задач.
```

## Что запомнить

- Вместо «найди пару перебором» спроси: какого значения не хватает?
- Сначала ищи среди прошлых элементов, потом добавляй текущий.
- Поиск в словаре — `O(1)` в среднем, порядок ключей не обещан.
