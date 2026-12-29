# Обход массива: for...of и entries

Чтобы вывести десять товаров, номера не нужны, нужны сами товары. Цикл `for...of` отдаёт их по одному.

## Архив Горизонта

Обход состава начинается с первого вагона. Кай идёт вдоль дверей и отмечает каждый. «Номер я и так вижу. Мне важно, закрыт он или нет».

## Каждый по очереди

```javascript run
const wagons = ["почта", "купе", "ресторан"];

for (const wagon of wagons) {
    console.log(wagon);
}
```

```text output
почта
купе
ресторан
```

Переменная на каждом шаге новая, поэтому её объявляют через `const`.

## Нужен и номер

```javascript run
const wagons = ["почта", "купе", "ресторан"];

for (const [index, wagon] of wagons.entries()) {
    console.log(`${index + 1}. ${wagon}`);
}
```

```text output
1. почта
2. купе
3. ресторан
```

`entries()` отдаёт пары «номер и значение». Номер с нуля, человеку показывают с единицы.

```predict js-q-201
Что появится?
---
const prices = [10, 20, 30];
let total = 0;
for (const price of prices) {
    if (price === 20) continue;
    total += price;
}
console.log(total);
= 40
> Двадцать пропустили, сложили десять и тридцать.
```

```bug
Вместо цен печатаются 0, 1, 2. Какая строка виновата?
---
const prices = [90, 60, 45];
for (const price in prices) { <-
    console.log(price);
}
> `in` перебирает номера, да ещё и текстом. Значения даёт `of`.
```

```fill js-q-202
Нужны номер и имя. Что вписать?
---
for (const [i, name] of names.[[entries|keys|length]]()) {
    console.log(i, name);
}
> `keys()` дал бы только номера.
```

```quiz js-q-203
Когда обычный `for` со счётчиком удобнее?
- [x] Когда идут через один или с конца
- [ ] Когда нужны все значения по порядку
- [ ] Когда нужно остановиться раньше
> Остановиться можно и в `for...of`: `break` работает в обоих.
```

```work
Не меняй список, по которому идёшь
Удалил элемент прямо в обходе, и следующий сдвинулся на его место: цикл его пропустит. На двух записях это незаметно, а в отчёте теряется каждая вторая. Поэтому либо собирают новый список, либо идут с конца. Обычно выбирают новый: для этого есть `filter`, он в следующем уроке.
```

```compare javascript
for (const [i, name] of names.entries()) {
    console.log(i, name);
}
=== typescript
for (const [i, name] of names.entries()) {
    console.log(i, name);
}
> Запись та же.
=== python
for i, name in enumerate(names):
    print(i, name)
> `enumerate` это `entries()`. И важно слово: `of` даёт значения, а `in` номера.
=== java
for (String name : names) {
    System.out.println(name);
}
> Двоеточие заменяет слово `of`, а номер можно получить сразу через `entries()`.
=== csharp
foreach (var (i, name) in names.Index()) {
    Console.WriteLine($"{i} {name}");
}
> `foreach` это `for...of`, а `Index()` это `entries()`.
=== cpp
for (const auto& name : names) {
    std::cout << name << "\n";
}
> Двоеточие заменяет `of`. Знак `&` не нужен: объекты и так не копируются.
=== c
for (int i = 0; i < count; i++) {
    printf("%s\n", names[i]);
}
> Счётчик не обязателен: `for...of` отдаёт сами значения.
=== php
foreach ($names as $i => $name) {
    echo $i, $name;
}
> `foreach` это `for...of`, а номер дают `entries()`.
=== go
for i, name := range names {
	fmt.Println(i, name)
}
> `range` даёт пару всегда, а здесь за номером обращаются к `entries()`.
=== kotlin
for ((i, name) in names.withIndex()) {
    println("$i $name")
}
> `withIndex()` это `entries()`, а вместо `in` пишут `of`.
=== swift
for (i, name) in names.enumerated() {
    print(i, name)
}
> `enumerated()` это `entries()`, а вместо `in` пишут `of`.
=== rust
for (i, name) in names.iter().enumerate() {
    println!("{i} {name}");
}
> `enumerate()` это `entries()`, а вместо `in` пишут `of`.
```

## Что запомнить

- `for (const item of list)` отдаёт значения.
- `list.entries()` отдаёт номер и значение.
- `for...in` для массивов не берут.
