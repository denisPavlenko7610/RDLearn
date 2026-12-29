# Объединения и сужение

Значение бывает числом или текстом. Ответ бывает удачным или ошибкой. «Или» в TypeScript пишут чертой: `|`.

## Архив Горизонта

У шлюза три положения: открыт, закрыт, моет окна. Автомат знал два и на третьем открыл всё. Теперь у Дельты очень чистый коридор.

## Одно из перечисленных

```typescript run
type Gate = 'открыт' | 'закрыт' | 'мойка';

function color(gate: Gate): string {
    if (gate === 'открыт') return '🟢';
    if (gate === 'закрыт') return '🔴';
    return '🔵';
}

console.log(color('мойка'), color('открыт'));
```

```text output
🔵 🟢
```

`Gate` это **объединение** (union) трёх литеральных типов. Написать `color('открыто')` нельзя: такого положения нет, и редактор подскажет существующие.

## Сужение

Пока значение «или строка, или число», доступно только общее. Проверка **сужает** тип внутри ветки.

```typescript run
function show(value: string | number | null): string {
    if (value === null) return 'нет данных';
    if (typeof value === 'string') return value.toUpperCase();
    return value.toFixed(1);
}

console.log(show('док'), show(3.14159), show(null));
```

```text output
ДОК 3.1 нет данных
```

После двух `return` компилятор сам понял, что осталось число.

```pairs
Чем сузить тип?
string | number = typeof value === 'string'
Date | string = value instanceof Date
{fly(): void} | {swim(): void} = 'fly' in value
Ship | undefined = value !== undefined
> Это обычные проверки JavaScript. Компилятор просто внимательно их читает.
```

```bug
Ноль посетителей превратился в «нет данных». Какая строка виновата?
---
function visitors(count: number | null): string {
    if (!count) return 'нет данных'; <-
    return `гостей: ${count}`;
}
> `!count` истинно и для `null`, и для `0`. Проверяй точно: `count === null`.
```

## Каждому случаю свои данные

```typescript run
type Reply =
    | {status: 'ждём'}
    | {status: 'готово'; ships: string[]}
    | {status: 'ошибка'; reason: string};

function describe(reply: Reply): string {
    switch (reply.status) {
        case 'ждём':
            return 'спрашиваем порт…';
        case 'готово':
            return `кораблей: ${reply.ships.length}`;
        case 'ошибка':
            return `не вышло: ${reply.reason}`;
    }
}

console.log(describe({status: 'готово', ships: ['Чайка', 'Кит']}));
console.log(describe({status: 'ошибка', reason: 'туман'}));
```

```text output
кораблей: 2
не вышло: туман
```

Общее поле `status` работает меткой. Такое объединение называют **размеченным** (discriminated union). `reply.reason` доступна только там, где она бывает.

А теперь главное. Добавь четвёртый случай и забудь про него:

```typescript run broken
type Gate = 'открыт' | 'закрыт' | 'мойка';

function color(gate: Gate): string {
    switch (gate) {
        case 'открыт':
            return '🟢';
        case 'закрыт':
            return '🔴';
    }
}
```

Компилятор заметил дорогу, на которой функция ничего не возвращает.

```quiz ts-q-041
Чем размеченное объединение лучше объекта `{loading, ships?, reason?}`?
- [x] В нём нельзя описать невозможное: и ошибку, и корабли сразу
- [ ] Оно занимает меньше памяти
- [ ] Оно работает быстрее
> У объекта с флагами восемь сочетаний, а смысла в них три. Остальные пять ждут случая стать ошибкой.
```

```compare typescript
type Reply = {ok: true; ships: string[]} | {ok: false; reason: string};
=== csharp
union Reply(Ready, Failed); // C# 15, раньше базовый record и наследники
> Объединения появились в C# 15. До них случаи описывали наследниками и разбирали через `switch`.
=== java
sealed interface Reply permits Ready, Failed {}
> `sealed` перечисляет наследников, поэтому `switch` знает, что случаев больше нет.
=== python
Reply = Ready | Failed
> Запись такая же, разбирают через `match`. Полноту проверяет mypy.
=== javascript
if (reply.status === 'готово') { /* … */ }
> Разбор тот же, но забытый случай никто не заметит.
=== cpp
using Reply = std::variant<Ready, Failed>;
> Разбирают через `std::visit`, он тоже требует все случаи.
=== c
struct reply { enum status status; union { struct ready ready; struct failed failed; }; };
> Метку и объединение держат рядом, но следить за ними приходится самому.
=== go
type Reply interface{ isReply() }
> Объединений нет, обычно возвращают два значения: `ships, err`.
=== kotlin
sealed interface Reply
> `when` требует разобрать всех наследников.
=== swift rust
enum Reply { case ready([Ship]), failed(String) }
> Перечисления с данными встроены в язык, забытый случай не соберётся.
=== php
enum Status { case Ready; case Failed; }
> Перечисление есть, но своих данных у случаев нет.
```

```work
Состояние экрана это объединение
«Загружается», «пусто», «ошибка», «данные»: почти каждый экран описывают одним размеченным объединением вместо четырёх флагов. Тогда крутилка не покажется поверх ошибки, а новый случай сам подсветит все места, которые нужно дописать.
```

## Что запомнить

- `|` значит «одно из».
- Проверка сужает тип внутри ветки.
- Метка в общем поле даёт каждому случаю свои данные.
