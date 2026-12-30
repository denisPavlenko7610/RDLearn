# Деструктуризация и три точки

`order.customer.name`, `order.customer.phone`, `order.total`… Длинные пути повторяются в каждой строке. Нужные поля можно вынуть сразу.

## Архив Горизонта

Рен разбирает старый передатчик. «Мне нужны две катушки. Незачем носить за собой весь ящик».

## Вынуть поля

```javascript run
const device = { model: "ГЗ-2", power: 40, year: 1988 };

const { model, power } = device;
const { year: made, owner = "неизвестен" } = device;

console.log(model, power, made, owner);
```

```text output
ГЗ-2 40 1988 неизвестен
```

- Имена в скобках совпадают с именами свойств.
- `year: made` кладёт `year` в переменную `made`.
- `owner = "неизвестен"` подставит запасное, если поля нет.

С массивом то же самое, только важен порядок:

```javascript run
const [first, , third] = ["Кай", "Рен", "Даша"];
console.log(first, third);

let a = 1;
let b = 2;
[a, b] = [b, a];
console.log(a, b);
```

```text output
Кай Даша
2 1
```

```bug
В консоли `undefined`. В какой строке ошиблись с именем?
---
const device = { model: "ГЗ-2", power: 40 };
const { name } = device; <-
console.log(name);
> Поля `name` нет, есть `model`. Нужно `{ model }` или `{ model: name }`.
```

## Прямо в параметрах

```javascript run
function describe({ model, power = 0 }) {
    return `${model}, ${power} Вт`;
}

console.log(describe({ model: "ГЗ-2", power: 40, year: 1988 }));
console.log(describe({ model: "Лампа" }));
```

```text output
ГЗ-2, 40 Вт
Лампа, 0 Вт
```

По первой строке сразу видно, что функции нужно. Порядок полей не важен.

## Копия с изменением

```javascript run
const device = { model: "ГЗ-2", power: 40 };
const updated = { ...device, power: 55, checked: true };
const { power, ...rest } = updated;

console.log(device.power, updated);
console.log(rest);
```

```text output
40 { model: 'ГЗ-2', power: 55, checked: true }
{ model: 'ГЗ-2', checked: true }
```

Три точки справа переносят все поля, слева собирают остаток.

```predict js-q-251
Что появится?
---
const base = { volume: 5, theme: "тёмная" };
const first = { ...base, volume: 8 };
const second = { volume: 8, ...base };
console.log(first.volume, second.volume);
= 8 5
> Побеждает то, что записано позже. Во второй строке старая громкость легла поверх новой.
```

```pairs
Что делает запись?
const { x } = point = достаёт поле x
const [x] = list = достаёт первый элемент
{ ...point, x: 5 } = копия с новым x
const { x, ...rest } = point = всё, кроме x
> Слева от `=` разбирают, справа собирают.
```

```quiz js-q-252
Нужен объект пользователя без пароля. Что подойдёт?
- [x] `const { password, ...safe } = user`
- [ ] `const safe = { ...user, password }`
- [ ] `const { safe } = user`
> Пароль ушёл в отдельную переменную, всё остальное собралось в `safe`, а `user` не изменился.
```

```compare javascript
const { model, power } = device;
const updated = { ...device, power: 55 };
=== typescript
const { model, power }: Device = device;
const updated = { ...device, power: 55 };
> Запись та же, но имени несуществующего поля никто не заметит.
=== python
updated = {**device, "power": 55}
> `**` это три точки. Достать поля по именам тоже можно одной строкой, в Python такое есть только в `match`.
=== java
if (device instanceof Device(var model, var power)) { }
> Поля достают по именам, а не по порядку, и отдельная проверка типа не нужна.
=== csharp
var updated = device with { Power = 55 };
var (model, power) = device;
> `with` это три точки. А достают поля по именам, а не по порядку.
=== cpp
auto [model, power] = device;
> Поля объекта достают по именам, порядок важен только у массивов.
=== c
struct Device updated = device;
updated.power = 55;
> Копия и изменение помещаются в одну строку.
=== php
["model" => $model, "power" => $power] = $device;
$updated = [...$device, "power" => 55];
> Очень похоже, только ключ не повторяют, если имя совпадает.
=== go
updated := device
updated.Power = 55
> Копия и изменение помещаются в одну строку, а простое присваивание здесь не копирует.
=== kotlin
val (model, power) = device
val updated = device.copy(power = 55)
> Поля достают по именам, а не по порядку, и `copy` не нужен.
=== swift
var updated = device
updated.power = 55
> Простое присваивание не копирует, нужны три точки.
=== rust
let Device { model, power, .. } = &device;
let updated = Device { power: 55, ..device.clone() };
> Очень похоже, но точек три и стоят они первыми: побеждает то, что позже.
```

```work
Настройки по умолчанию одной строкой
`{ ...defaults, ...options }` встречается почти в каждой библиотеке: сначала обычные значения, поверх то, что попросил человек. Но копия неглубокая: вложенный объект `options.headers` заменит старый целиком, а не дополнит. Поэтому вложенное раскладывают отдельно.
--- javascript
const config = {
    ...defaults,
    ...options,
    headers: { ...defaults.headers, ...options.headers },
};
```

## Что запомнить

- `const { a, b = 1 } = obj` достаёт поля и подставляет запасное.
- `{ ...old, field: value }` даёт изменённую копию.
- Выигрывает то, что написано позже.
