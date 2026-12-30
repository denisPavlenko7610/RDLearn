# Объекты

Имя, цена, картинка и остаток принадлежат одному товару. Четыре отдельные переменные легко перепутать, а объект держит всё вместе и под именами.

## Архив Горизонта

Иона достаёт карточку книги. «Название, автор, полка. Каждая строчка подписана. Попробуй-ка найти полку в списке без подписей».

## Имена и значения

```javascript run
const book = {
    title: "Атлас станций",
    pages: 240,
    available: true,
};

console.log(book.title);
book.pages = 256;
book.shelf = "Б-4";
delete book.available;
console.log(book);
```

```text output
Атлас станций
{ title: 'Атлас станций', pages: 256, shelf: 'Б-4' }
```

Каждая пара «имя: значение» называется **свойством**. Добавить новое можно в любой момент: просто запиши.

Если имя свойства лежит в переменной, нужны квадратные скобки:

```javascript run
const lights = { hall: true, roof: false };
const place = "roof";
console.log(lights[place]);
console.log(lights.place);
```

```text output
false
undefined
```

`lights.place` ищет свойство с именем «place», а его нет, поэтому `undefined`.

```fill js-q-241
Имя месяца лежит в переменной `month`. Как достать план?
---
const plan = { march: 12, april: 9 };
const month = "april";
console.log(plan[[[month]|.month|["month"]]]);
> Точка и кавычки берут имя буквально, а нужно значение переменной.
```

## Действия рядом с данными

Свойством может быть и функция, тогда её зовут **методом**. Внутри `this` это сам объект:

```javascript run
const lamp = {
    level: 2,
    brighter() {
        this.level++;
        return this.level;
    },
};

console.log(lamp.brighter());
```

```text output
3
```

## Обойти все свойства

```javascript run
const stock = { чай: 12, какао: 0, суп: 5 };

for (const [name, count] of Object.entries(stock)) {
    if (count === 0) console.log(`${name} закончился`);
}
console.log(Object.keys(stock).length);
```

```text output
какао закончился
3
```

`Object.keys` даёт имена, `Object.values` значения, `Object.entries` пары.

```predict js-q-242
Что появится?
---
const ticket = { seat: 7 };
ticket.seat = 9;
ticket.paid = true;
console.log(Object.keys(ticket).length, ticket.seat, ticket.price);
= 2 9 undefined
> Свойств стало два, место изменилось, а цены никто не записывал.
```

```quiz js-q-243
Как проверить, что свойство `phone` есть, даже если в нём `undefined`?
- [x] `"phone" in user`
- [ ] `user.phone`
- [ ] `user.phone !== undefined`
> Последние два не отличат «записали undefined» от «нет такого свойства».
```

```compare javascript
const book = { title: "Атлас", pages: 240 };
console.log(book.title);
=== typescript
const book: { title: string; pages: number } = { title: "Атлас", pages: 240 };
> Форму никто не проверяет: опечатка в имени даст `undefined`.
=== python
book = {"title": "Атлас", "pages": 240}
print(book["title"])
> Похоже на словарь, но доступ через точку, а нет ключа — `undefined`, а не `KeyError`.
=== java
record Book(String title, int pages) {}
var book = new Book("Атлас", 240);
> Класс не нужен: объект создают сразу, фигурными скобками, и поля можно менять.
=== csharp
var book = new { Title = "Атлас", Pages = 240 };
> Похоже на анонимный тип, только поля можно менять, добавлять и удалять.
=== cpp
struct Book { std::string title; int pages; };
Book book{"Атлас", 240};
> Объявлять структуру не нужно, и набор полей может меняться на ходу.
=== c
struct Book { const char *title; int pages; };
struct Book book = {"Атлас", 240};
> Объявлять структуру не нужно, и набор полей может меняться на ходу.
=== php
$book = ["title" => "Атлас", "pages" => 240];
echo $book["title"];
> Похоже на массив с ключами, только доступ через точку, а при присваивании копии нет.
=== go
book := struct{ Title string; Pages int }{"Атлас", 240}
> Тип не объявляют, и поле можно добавить в любой момент.
=== kotlin
data class Book(var title: String, var pages: Int)
val book = Book("Атлас", 240)
> Класс не нужен: объект создают сразу, фигурными скобками.
=== swift
struct Book { var title: String; var pages: Int }
let book = Book(title: "Атлас", pages: 240)
> Тип не нужен, и `const` не запрещает менять поля.
=== rust
struct Book { title: String, pages: u32 }
let book = Book { title: "Атлас".into(), pages: 240 };
> Объявлять структуру не нужно, а поля меняются без `mut`.
```

```work
Опечатка в имени живёт тихо
Написал `user.adress` вместо `address`, и программа не жалуется: получился `undefined`, который всплывёт через три функции. Это главная причина, по которой большие проекты переходят на TypeScript: он подчеркнёт опечатку сразу, а редактор подскажет имена полей.

Второе правило команд: форма объекта не меняется по дороге. Добавлять поля «когда понадобились» быстро, а разбираться потом долго.
```

## Что запомнить

- `book.title` берёт по имени, `book[name]` по значению переменной.
- Нет свойства — `undefined`, без ошибки.
- `Object.entries` помогает обойти всё содержимое.
