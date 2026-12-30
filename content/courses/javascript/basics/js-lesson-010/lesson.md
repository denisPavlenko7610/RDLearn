# Запасные значения: ??, || и ?.

Имя не указано — покажем «Гость». Громкость не задана — поставим 50. А если громкость равна нулю? Тогда человек выключил звук, и ставить 50 нельзя.

## Архив Горизонта

Дельта докладывает: «Датчик передал ноль. Предыдущая программа решила, что датчик молчит, и придумала пятьдесят. Экипаж получил неверную сводку».

## Что считается «нет»

В условии годится любое значение, и JavaScript сам решает, «да» это или «нет». «Нет» — это `false`, `0`, `""`, `null`, `undefined` и `NaN`. Всё остальное «да», даже `"0"` и `"false"`.

```javascript run
console.log(Boolean(0));
console.log(Boolean(""));
console.log(Boolean("0"));
console.log(Boolean("false"));
```

```text output
false
false
true
true
```

```predict js-q-460
Что выведет программа?
---
if ("0") console.log("раз");
if (0) console.log("два");
if ([]) console.log("три");
if (" ") console.log("четыре");
= раз
= три
= четыре
> Пустой список и строка с пробелом — «да». «Нет» всего шесть, всё остальное «да».
```

```pairs
Соедини значение с тем, как его поймёт `if`.
0 = нет
"0" = да
"" = тоже нет
[] = тоже да
> Чтобы проверить, пуст ли список, спроси длину: `list.length === 0`.
```

```bug
Программа говорит, что корзина не пуста. Какая строка обманывает?
---
const cart = [];
if (cart) {  <-
    console.log("Оформить заказ");
}
> Список есть, пусть и пустой. Нужно `cart.length > 0`.
```

```predict js-q-461
Что выведет программа?
---
console.log(!!"Кай", !!0, !!null);
= true false false
> Два восклицательных знака превращают любое значение в честное `true` или `false`. То же, что `Boolean(...)`.
```

## Два способа подставить запасное

```javascript run
const volume = 0;
console.log(volume || 50);
console.log(volume ?? 50);
```

```text output
50
0
```

- `a || b` берёт `b`, если `a` похоже на «нет». Честный ноль и пустая строка пропадут.
- `a ?? b` берёт `b`, только если `a` это `null` или `undefined`.

```predict js-q-101
Что появится?
---
const title = "";
const count = null;
console.log(`[${title ?? "Без названия"}]`);
console.log(`[${title || "Без названия"}]`);
console.log(count ?? 0);
= []
= [Без названия]
= 0
> Пустая строка для `??` это нормальное значение, поэтому в скобках пусто. `||` её заменил.
```

```quiz js-q-102
Скидка может быть 0, а может не прийти. Что написать?
- [x] `discount ?? 10`
- [ ] `discount || 10`
- [ ] `discount && 10`
> `||` превратил бы честный ноль в десять процентов.
```

```walk
const volume = settings.volume ?? 50;
---
Посмотрели налево: `settings.volume`
> 1
Там `null` или `undefined`? Берём 50
> 1
Там что угодно другое, даже 0? Берём его
> 1
```

```pairs
Соедини случай с нужным знаком.
громкость может быть нулём = ??
пустое имя тоже нужно заменить на «Гость» = ||
число комнат, где ноль — ошибка ввода = тоже ||
выключенный звук false нужно сохранить = тоже ??
> Спроси себя: ноль и пустая строка — это настоящий ответ?
```

```predict js-q-462
Что выведет программа?
---
const settings = {sound: false, name: "", volume: 0};
console.log(settings.sound ?? true, settings.sound || true);
console.log(settings.name || "Гость", settings.volume ?? 50);
= false true
= Гость 0
> `||` включил звук, который человек выключил. Вот так и портят настройки.
```

```javascript run broken
const x = null || undefined ?? "запас";
```

Мешать `||` и `??` без скобок запрещено: неясно, что считать первым. Поставь скобки.

```javascript run
const settings = {volume: null};
settings.volume ??= 50;
settings.theme ??= "тёмная";
settings.volume ??= 80;
console.log(settings);
```

```text output
{ volume: 50, theme: 'тёмная' }
```

`??=` записывает значение, только если там пусто. Вторая попытка поменять громкость уже ничего не сделала.

## Заглянуть осторожно

У значения может не быть того, что мы ищем внутри. Запись `?.` спрашивает: если слева пусто, верни `undefined` и не падай.

```javascript run
const passenger = null;
console.log(passenger?.name);
console.log(passenger?.name ?? "Гость");
```

```text output
undefined
Гость
```

Без знака вопроса программа остановилась бы с `TypeError`: у `null` ничего нет внутри.

```order
Как считается `passenger?.name ?? "Гость"`, когда passenger пуст?
1. Слева от ?. стоит null
2. Имя не ищут, получается undefined
3. ?? видит undefined
4. Ответ: "Гость"
> Две короткие записи вместе заменяют длинную проверку.
```

```compare javascript
const volume = settings?.volume ?? 50;
=== typescript
const volume: number = settings?.volume ?? 50;
> Записи те же, их придумали вместе.
=== python
volume = settings.volume if settings is not None else 50
> Оператора `?.` в Python нет. А `or` ведёт себя как `||`: тоже съедает честный ноль.
=== csharp
int volume = settings?.Volume ?? 50;
> Всё так же. Только `??` смотрит на две пустоты: `null` и `undefined`.
=== swift
let volume = settings?.volume ?? 50
> Всё так же. Но напоминания не будет: пустым может оказаться любое значение, а не только `Optional`.
=== kotlin
val volume = settings?.volume ?: 50
> Вместо `?:` пишут `??`. Знак `? :` в JavaScript занят коротким условием.
=== java
int volume = settings != null ? settings.volume : 50;
> Длинная проверка сжимается в `?.` и `??`.
=== cpp c
int volume = settings ? settings->volume : 50;
> Ноль тоже считается «нет», как и в C. Поэтому для запасных значений есть отдельный `??`.
=== go
volume := 50
if settings != nil {
	volume = settings.Volume
}
> Проверка сжимается в `?.` и `??`. А вот ноль в условии считается «нет», хотя в Go такое условие не собралось бы.
=== php
$volume = $settings?->volume ?? 50;
> Почти то же самое, только стрелка превратилась в точку.
=== rust
let volume = settings.map(|s| s.volume).unwrap_or(50);
> `Option` здесь нет: пустота это `null` или `undefined`, и помнить о ней нужно самому.
```

```work
Знак вопроса ставят не везде
`user?.address?.city?.name` выглядит надёжно, но прячет ошибку: если адрес обязан быть, пусть программа громко скажет, что его нет. Поэтому `?.` ставят там, где пустота законна: необязательное поле, данные, которые ещё загружаются.
+ меньше длинных проверок
- ошибка «данные потерялись» превращается в пустое место на странице
```

## Цепочка вопросов

`?.` можно ставить на каждом шаге, где что-то может отсутствовать.

```javascript run
const trains = [
    {number: 12, driver: {name: "Кай", phone: null}},
    {number: 14, driver: null},
    {number: 16},
];

for (const train of trains) {
    console.log(train.number, train.driver?.name ?? "машинист не назначен");
}
console.log(trains[5]?.number);
console.log(trains[0].driver?.phone?.length ?? "телефона нет");
```

```text output
12 Кай
14 машинист не назначен
16 машинист не назначен
undefined
телефона нет
```

```pairs
Соедини запись с тем, что она проверяет.
user?.name = есть ли user
list?.[0] = есть ли список
callback?.() = есть ли функция, которую вызываем
user.address?.city = есть ли адрес, а user обязан быть
> Вопрос всегда относится к тому, что стоит **слева** от `?.`.
```

```predict js-q-463
Что выведет программа?
---
const passenger = {name: "Мира"};
console.log(passenger.ticket?.seat.number);
console.log(passenger.wave?.());
= undefined
= undefined
> Билета нет, и всё, что правее, даже не вычислялось. Поэтому `seat.number` не упал.
```

```javascript run crash
const passenger = {ticket: {}};
console.log(passenger.ticket?.seat.number);
```

Билет есть, а места в нём нет. Вопрос стоит не там, где пусто: нужен `ticket?.seat?.number`.

```quiz js-q-464
Почему не стоит писать `?.` везде?
- [ ] Стоит
- [x] Ошибка спрячется: вместо понятного падения получишь тихий `undefined`
- [ ] Он медленный
> Пиши там, где пустота — обычное дело. Обязательное пусть падает сразу.
```

## Запасное для нескольких мест

```javascript run
const typed = undefined;
const saved = null;
const usual = 50;
console.log(typed ?? saved ?? usual);

function greet(name) {
    return `Привет, ${name?.trim() || "Гость"}`;
}
console.log(greet("  Рен "), "|", greet("   "), "|", greet(undefined));
```

```text output
50
Привет, Рен | Привет, Гость | Привет, Гость
```

Сначала осторожно обрезали пробелы, потом заменили пустоту. Здесь `||` как раз нужен: имя из одних пробелов тоже считаем отсутствием.

```fill js-q-465
Город может не прийти вместе с адресом. Что вставить?
---
const user = {name: "Иона"};
console.log(user.address[[?.city|.city|?city]] ?? "город не указан");
> Без вопросительного знака программа упала бы: `address` нет.
```

## Сводка Дельты

Ноль — это показание, а не молчание. Молчащий датчик так и назовём.

```javascript run
const sensors = [
    {name: "давление", value: 0, unit: "бар"},
    {name: "температура", value: 21, unit: "°"},
    {name: "дверь", value: false},
    {name: "вода"},
    null,
];

for (const sensor of sensors) {
    const name = sensor?.name ?? "неизвестный датчик";
    const value = sensor?.value ?? "молчит";
    const unit = value === "молчит" ? "" : sensor.unit ?? "";
    console.log(`${name}: ${value}${unit}`);
}
```

```text output
давление: 0бар
температура: 21°
дверь: false
вода: молчит
неизвестный датчик: молчит
```

```quiz js-q-466
Что показала бы прежняя программа с `sensor.value || 50`?
- [ ] То же самое
- [ ] Упала бы на первом датчике
- [x] Давление 50 и дверь 50, хотя ноль и `false` — настоящие ответы
> И экипаж снова получил бы неверную сводку.
```

```order
Собери чтение громкости: из команды, из настроек, по умолчанию.
1. const fromCommand = args.volume;
2. const fromSettings = settings?.volume;
3. const volume = fromCommand ?? fromSettings ?? 50;
4. console.log(volume);
> Кто ближе к человеку, тот и важнее.
```

## Что запомнить

- «Нет» — это `false`, `0`, `""`, `null`, `undefined`, `NaN`. Пустой список — «да».
- Ноль и `false` важны — пиши `??`. Пустую строку тоже нужно заменить — `||`.
- `?.` спрашивает о том, что слева. Ставь его только там, где пустота обычна.
- `x ??= 50` записывает, если пусто.
