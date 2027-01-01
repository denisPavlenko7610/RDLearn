# Сортировка и соединение

Приведём список в порядок и соберём из него одну строку.

## Архив Горизонта

Утренний список дежурных Зои каждый раз читался в другом порядке, и замену искали дважды.

```lua run
local names = {"Мира", "Кай", "Рен"}
table.sort(names)
print(table.concat(names, ", "))
```

```text output
Кай, Мира, Рен
```

`table.sort` меняет сам список по возрастанию. `table.concat` склеивает элементы с разделителем в строку.

```quiz lua-q-026
Что делает table.sort(list)?
- [x] Меняет порядок в самом списке
- [ ] Возвращает новый отсортированный список
- [ ] Сортирует только числа
> Исходный список изменяется, поэтому копию делают заранее.
```

## Свой порядок

```lua run
local scores = {4, 9, 2}
table.sort(scores, function(a, b) return a > b end)
print(table.concat(scores, " "))
```

```text output
9 4 2
```

Вторым аргументом передают функцию, которая отвечает, должен ли `a` стоять раньше `b`. Она обязана давать `false` для равных элементов.

```quiz lua-q-027
Какая функция сортирует по убыванию?
- [x] function(a, b) return a > b end
- [ ] function(a, b) return a < b end
- [ ] function(a, b) return a >= b end
> Для равных значений функция должна говорить false.
```

## Найди ошибку

```lua run
local list = {3, 1, 2}
local sorted = table.sort(list)
print(sorted)
print(table.concat(list, " "))
```

```text output
nil
1 2 3
```

`table.sort` ничего не возвращает. Пользуйся самим `list`.

```bug lua-q-1293
Сортировка по убыванию иногда падает с «invalid order function». Какая строка виновата?
---
local scores = {5, 9, 5, 2}
table.sort(scores, function(a, b)
    return a >= b <-
end)
print(table.concat(scores, " "))
> Для двух пятёрок функция отвечает `true` в обе стороны: каждая должна стоять раньше другой. Нужно строгое `a > b`.
```

```compare lua
local tags = {"B", "A"}
table.sort(tags)
print(table.concat(tags, "-"))
=== python
tags = ["B", "A"]
tags.sort()
print("-".join(tags))
> В Python join вызывают у строки-разделителя. В Lua разделитель передают вторым аргументом table.concat.
=== javascript typescript
const tags = ["B", "A"];
tags.sort();
console.log(tags.join("-"));
> В Lua обе функции получают список первым аргументом. Дефис между метками задаёт второй аргумент table.concat.
=== java
String[] tags = {"B", "A"};
java.util.Arrays.sort(tags);
System.out.println(String.join("-", tags));
> Java принимает разделитель первым аргументом String.join. В Lua первым идёт список.
=== csharp
string[] tags = {"B", "A"};
Array.Sort(tags);
Console.WriteLine(string.Join("-", tags));
> В Lua обе функции получают список первым аргументом. Дефис между метками задаёт второй аргумент table.concat.
=== cpp
std::vector<std::string> tags{"B", "A"};
std::sort(tags.begin(), tags.end());
std::cout << tags[0] << "-" << tags[1] << "\n";
> В C++ здесь явно выводятся два элемента. В Lua table.concat ставит разделитель между всеми соседями.
=== c
char tags[] = {'B', 'A'};
if (tags[0] > tags[1]) {
    char t = tags[0]; tags[0] = tags[1]; tags[1] = t;
}
printf("%c-%c\n", tags[0], tags[1]);
> Здесь вручную сравниваются ровно два символа. В Lua для списка любой длины подходят table.sort и table.concat.
=== php
$tags = ["B", "A"];
sort($tags);
echo implode("-", $tags), PHP_EOL;
> У implode разделитель идёт первым, у table.concat вторым.
=== go
tags := []string{"B", "A"}
sort.Strings(tags)
fmt.Println(strings.Join(tags, "-"))
> В Lua обе функции получают список первым аргументом. Дефис между метками задаёт второй аргумент table.concat.
=== kotlin
val tags = mutableListOf("B", "A")
tags.sort()
println(tags.joinToString("-"))
> В Lua обе функции получают список первым аргументом. Дефис между метками задаёт второй аргумент table.concat.
=== swift
var tags = ["B", "A"]
tags.sort()
print(tags.joined(separator: "-"))
> В Lua обе функции получают список первым аргументом. Дефис между метками задаёт второй аргумент table.concat.
=== rust
let mut tags = ["B", "A"];
tags.sort();
println!("{}", tags.join("-"));
> В Lua обе функции получают список первым аргументом. Дефис между метками задаёт второй аргумент table.concat.
```

```work
Таблица рекордов
Сортируют по очкам, а при равных по имени: иначе строки прыгают при каждом обновлении. На экран берут десять первых. Когда игроков тысячи, порядок держит сервис, в Roblox это `OrderedDataStore`.
```

## Что запомнить

- `table.sort` меняет список на месте.
- `table.concat` склеивает в строку.
- Функция сравнения не должна считать равных «меньше».
