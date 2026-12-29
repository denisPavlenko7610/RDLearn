# Ссылки, копии и JSON

Меняешь настройку в одном месте, а она меняется в другом. Это не волшебство: два имени смотрят на один объект.

## Архив Горизонта

Вера показывает журнал коллеге из дневной смены. «Он сказал: „возьму почитать“. И вычеркнул три строки. Оказалось, читал он не копию».

## Одно на двоих

```javascript run
const day = { lamp: "вкл" };
const night = day;
night.lamp = "выкл";

console.log(day.lamp);
console.log(day === night);
console.log({ lamp: "выкл" } === { lamp: "выкл" });
```

```text output
выкл
true
false
```

Переменная хранит не сам объект, а путь к нему. Знак `=` копирует путь. И `===` сравнивает пути: два одинаковых с виду объекта всё равно разные.

```diagram
day <class> | переменная
night <class> | переменная
lamp object <data> | один объект
  lamp = "выкл"
---
day -> lamp object
night -> lamp object
---
1. day > lamp object: Объект создан один раз, `day` помнит к нему путь.
2. night > lamp object: `night = day` скопировал путь, а не объект.
3. lamp object: Изменили через `night`, увидели через `day`.
> Числа и строки копируются целиком, объекты и массивы нет.
```

## Настоящая копия

```javascript run
const original = { name: "Пост", tags: ["ночь"] };
const shallow = { ...original };
shallow.name = "Крыша";
shallow.tags.push("ветер");

console.log(original.name);
console.log(original.tags);
```

```text output
Пост
[ 'ночь', 'ветер' ]
```

Три точки скопировали только верхний слой. Список внутри остался общим. Полную копию в браузере и Node.js делает `structuredClone(original)`.

```quiz js-q-261
Функция получила объект и поменяла в нём поле. Что увидит тот, кто вызвал?
- [x] Изменённый объект
- [ ] Старый: функция работала с копией
- [ ] Ошибку
> В функцию приходит путь к тому же объекту. Поэтому хорошая функция возвращает новый, а чужой не трогает.
```

## Объект текстом

По сети и в файл уходит текст. Его формат называется **JSON**:

```javascript run
const order = { id: 7, items: ["чай"], note: undefined };
const text = JSON.stringify(order);
console.log(text);

const back = JSON.parse(text);
console.log(back.items[0], back === order);
```

```text output
{"id":7,"items":["чай"]}
чай false
```

`undefined` и функции в JSON не попадают. Даты превращаются в строки и сами обратно датами не станут.

```predict js-q-262
Что появится?
---
const text = '{"open":true,"seats":4}';
const cafe = JSON.parse(text);
cafe.seats--;
console.log(cafe.seats, text.includes("4"));
= 3 true
> Объект из текста живёт отдельно. Сам текст не изменился.
```

```bug
Программа остановится с `SyntaxError`. Где виновник?
---
const good = '{"id": 7}';
const bad = "{id: 7}"; <-
console.log(JSON.parse(good).id);
console.log(JSON.parse(bad).id);
> В JSON имена обязательно в двойных кавычках. Ошибётся вызов `parse`, но исправлять нужно текст.
```

```work
Чужой JSON может быть любым
Сервер обновили, поле переименовали, вместо списка пришёл `null`. `JSON.parse` проверит только запятые и кавычки, а не смысл. Поэтому на границе программы данные проверяют: вручную или библиотекой со схемой, например Zod. Внутри дальше уже можно доверять.

И никогда не клади в JSON для браузера лишнее: пароль, служебные поля. Всё, что пришло в браузер, пользователь может прочитать.
```

```compare javascript
const text = JSON.stringify(order);
const back = JSON.parse(text);
=== typescript
const back = JSON.parse(text) as Order;
> Проверки формы нет ни там, ни здесь: `as` только обещает.
=== python
text = json.dumps(order)
back = json.loads(text)
> Импорт не нужен. `None` это `null`, а поля с `undefined` просто пропадают.
=== java
String text = mapper.writeValueAsString(order);
> Библиотека и класс не нужны: JSON сразу становится обычным объектом.
=== csharp
string text = JsonSerializer.Serialize(order);
var back = JsonSerializer.Deserialize<Order>(text);
> Тип указывать не нужно, но и проверки нет: придёт что пришло.
=== cpp
nlohmann::json back = nlohmann::json::parse(text);
> Библиотека не нужна, разбор JSON встроен в язык.
=== c
cJSON *back = cJSON_Parse(text);
> Библиотека не нужна, и память освобождать не придётся.
=== php
$text = json_encode($order);
$back = json_decode($text, true);
> Разбор всегда даёт обычный объект, флаг `true` не нужен, а при ошибке сразу исключение.
=== go
text, err := json.Marshal(order)
err = json.Unmarshal(text, &back)
> Структура и теги не нужны, а об ошибке сообщит исключение, а не `err`.
=== kotlin
val text = Json.encodeToString(order)
val back = Json.decodeFromString<Order>(text)
> Класс с `@Serializable` не нужен, но и форму никто не проверит.
=== swift
let back = try JSONDecoder().decode(Order.self, from: data)
> Тип указывать не нужно, но и форму никто не проверит.
=== rust
let back: Order = serde_json::from_str(&text)?;
> Структура не нужна, но и форму никто не проверит.
```

## Что запомнить

- `=` даёт второе имя, а не копию.
- `{ ...obj }` копирует верхний слой, `structuredClone` всё.
- `JSON.stringify` делает текст, `JSON.parse` — новый объект.
