# Словари map и set

Искать человека в списке из тысячи долго: придётся спросить каждого. **Словарь** находит значение сразу по ключу.

## Архив Горизонта

Зоя завела словарь «кто что пьёт». Рен заглянул и попросил себя. Себя там не было. Но от вопроса он появился, с нулём чашек. Теперь Рен обижен на словарь, а словарь на Рена.

## map: ключ и значение

```cpp run
#include <iostream>
#include <map>
#include <string>

int main() {
    std::map<std::string, int> cups{{"Ren", 9}, {"Mira", 2}};
    cups["Kai"] = 3;
    cups["Mira"] += 1;

    for (const auto& [name, count] : cups) {
        std::cout << name << ": " << count << '\n';
    }
}
```

```text output
Kai: 3
Mira: 3
Ren: 9
```

- `cups["Kai"]` находит значение, а если ключа нет, **создаёт** его с нулём.
- `std::map` держит ключи по порядку: здесь по алфавиту.
- `[name, count]` раскладывает пару на два имени.

```predict cpp-q-101
Просто спросили
---
#include <iostream>
#include <map>
#include <string>

int main() {
    std::map<std::string, int> cups{{"Mira", 2}};
    if (cups["Ren"] > 0) {
        std::cout << "пьёт\n";
    }
    std::cout << cups.size() << '\n';
}
= 2
> `[]` добавил Рена с нулём. Чтобы только спросить, бери `contains` или `find`.
```

## Спросить и не создать

```cpp run
#include <iostream>
#include <map>
#include <string>

int main() {
    const std::map<std::string, int> cups{{"Mira", 2}};

    std::cout << cups.contains("Ren") << '\n';
    if (auto it = cups.find("Mira"); it != cups.end()) {
        std::cout << it->first << " пьёт " << it->second << '\n';
    }
}
```

```text output
0
Mira пьёт 2
```

**`find`** возвращает место находки, **`end()`** значит «не нашёл». У находки есть `first`, ключ, и `second`, значение.

```bug cpp-q-102
Не соберётся. Почему?
---
void show(const std::map<std::string, int>& cups) {
    if (cups.empty()) return;
    std::cout << cups["Mira"]; <-
}
> `[]` может добавить ключ, а словарь `const`. Читай через `cups.at("Mira")` или `find`.
```

## Сосчитать повторы

Словарь с нулём на старте сам просится в счётчики.

```cpp run
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

int main() {
    std::vector<std::string> orders{"tea", "cocoa", "tea", "tea"};
    std::unordered_map<std::string, int> total;
    for (const auto& drink : orders) {
        ++total[drink];
    }
    std::cout << "tea " << total["tea"] << ", cocoa " << total["cocoa"] << '\n';
}
```

```text output
tea 3, cocoa 1
```

**`std::unordered_map`** ищет ещё быстрее, но порядок у него какой попало. Поэтому перебирать его ради вывода не стоит.

## set: только ключи

```cpp run
#include <iostream>
#include <set>

int main() {
    std::set<int> rooms{7, 3, 7, 1};
    auto [place, isNew] = rooms.insert(3);
    std::cout << rooms.size() << ' ' << isNew << '\n';
    for (int room : rooms) {
        std::cout << room << ' ';
    }
    std::cout << '\n';
}
```

```text output
3 0
1 3 7 
```

Повторов нет, всё по порядку, а `insert` заодно отвечает, было ли значение раньше.

```quiz cpp-q-103
Нужно вывести гостей по алфавиту и по имени узнать номер комнаты.
- [ ] `std::set`
- [x] `std::map`
- [ ] `std::unordered_map`
> Нужны и значение, и порядок. `unordered_map` нашёл бы, но алфавит пришлось бы наводить отдельно.
```

```compare cpp
std::map<std::string, int> cups;
++cups["Ren"];
bool has = cups.contains("Mira");
=== c
int *count = find(&table, "Ren");
> В языке словаря нет: пишут свой или берут библиотеку.
=== csharp
cups["Ren"] = cups.GetValueOrDefault("Ren") + 1;
bool has = cups.ContainsKey("Mira");
> Чтение несуществующего ключа бросит исключение.
=== java
cups.merge("Ren", 1, Integer::sum);
boolean has = cups.containsKey("Mira");
> `HashMap` без порядка, `TreeMap` по порядку.
=== kotlin
cups["Ren"] = (cups["Ren"] ?: 0) + 1
val has = "Mira" in cups
> Нет ключа, значит, `null`.
=== python
cups["Ren"] = cups.get("Ren", 0) + 1
has = "Mira" in cups
> Для подсчёта есть `Counter`.
=== javascript typescript
cups.set('Ren', (cups.get('Ren') ?? 0) + 1);
const has = cups.has('Mira');
> `Map` помнит порядок добавления.
=== swift
cups["Ren", default: 0] += 1
let has = cups["Mira"] != nil
> Значение по умолчанию прямо в скобках.
=== rust
*cups.entry("Ren").or_insert(0) += 1;
let has = cups.contains_key("Mira");
> `entry` делает то же, что `[]` в C++, но явно.
=== go
cups["Ren"]++
_, has := cups["Mira"]
> Чтение несуществующего даёт ноль и ничего не создаёт.
=== php
$cups['Ren'] = ($cups['Ren'] ?? 0) + 1;
$has = isset($cups['Mira']);
> Обычный массив.
```

```work
map или unordered_map
На сотне ключей разницы не видно, берут `map`: порядок удобен в логах и тестах. Когда ключей много, а поиск в горячем месте, ставят `unordered_map` и меряют. В движках часто пишут свои таблицы: стандартная обязана хранить элементы по одному, и процессор скучает.
```

## Что запомнить

- `[]` создаёт недостающий ключ, `find` и `contains` нет.
- `map` держит порядок, `unordered_map` быстрее ищет.
- `set` хранит значения без повторов.
