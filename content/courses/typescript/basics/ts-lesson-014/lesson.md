# Ошибки и ожидание

Функция может не справиться. В её подписи об этом ни слова: TypeScript не показывает, что функция бросает.

## Архив Горизонта

На аварийной кнопке Рена написано «нажать». Что будет дальше, не написано. Рен узнал вместе со всеми.

## Неудача как результат

```typescript run
type Result<Value, Problem = string> = {ok: true; value: Value} | {ok: false; problem: Problem};

function parseAge(text: string): Result<number> {
    const age = Number(text);
    if (!Number.isInteger(age)) return {ok: false, problem: `«${text}» не целое число`};
    if (age < 0) return {ok: false, problem: 'возраст не бывает отрицательным'};
    return {ok: true, value: age};
}

for (const text of ['30', 'много', '-2']) {
    const age = parseAge(text);
    console.log(age.ok ? age.value + 1 : age.problem);
}
```

```text output
31
«много» не целое число
возраст не бывает отрицательным
```

Теперь неудача видна в подписи, и достать `value`, не проверив `ok`, не получится. Бросают ошибки там, где продолжать нельзя, а ожидаемые отказы возвращают.

## В catch лежит unknown

```typescript run
function open(door: string) {
    if (door !== 'главная') throw new RangeError(`нет двери «${door}»`);
}

try {
    open('тайная');
} catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    console.log('не вышло:', text);
}
```

```text output
не вышло: нет двери «тайная»
```

Бросить можно что угодно, хоть строку. Поэтому компилятор просит сначала выяснить, что поймали.

## Ни одного забытого случая

```typescript run broken
type Alarm = 'дым' | 'вода' | 'туман';

function unexpected(value: never): never {
    throw new Error(`Неизвестный случай: ${value}`);
}

function react(alarm: Alarm): string {
    switch (alarm) {
        case 'дым':
            return 'зовём Рена';
        case 'вода':
            return 'закрываем шлюз';
        default:
            return unexpected(alarm);
    }
}
```

В `default` дошёл `'туман'`, а `unexpected` принимает только **`never`**, то есть «сюда никто не дойдёт». Допиши случай, и ошибка исчезнет.

```quiz ts-q-141
Зачем `unexpected` ещё и бросает ошибку, если компилятор и так всё проверил?
- [x] Снаружи может прийти значение, о котором типы не знают
- [ ] Без этого `never` не работает
- [ ] Для красоты
> Сервер обновили раньше страницы, и пришёл новый вид тревоги. Лучше понятная ошибка, чем тишина.
```

## Промис и его содержимое

```typescript run
const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

async function loadCrew(ship: string): Promise<string[]> {
    await wait(10);
    return ship === 'Чайка' ? ['Кай', 'Ада'] : [];
}

type Crew = Awaited<ReturnType<typeof loadCrew>>; // string[]

const [gull, ghost]: [Crew, Crew] = await Promise.all([loadCrew('Чайка'), loadCrew('Призрак')]);
console.log(gull.length, ghost.length);
```

```text output
2 0
```

Асинхронная функция всегда возвращает `Promise<…>`. **`Awaited`** снимает обёртку в типах, как `await` в коде.

```bug
Условие всегда истинно. Какая строка?
---
async function isOpen(place: string): Promise<boolean> { return place === 'порт'; }
async function enter(place: string) {
    if (isOpen(place)) console.log('заходим'); <-
}
> Забыт `await`: промис это объект, а объект всегда «да». Компилятор здесь предупредит: ошибка TS2801.
```

```compare typescript
type Result<T> = {ok: true; value: T} | {ok: false; problem: string};
=== csharp java python php
throw new FormatException("не число");
> Ожидаемые отказы там чаще бросают. В Java проверяемые исключения хотя бы видны в подписи.
=== javascript
return {error: 'не число'};
> Договориться можно, но никто не напомнит проверить.
=== cpp
std::expected<int, std::string> parseAge(std::string_view text);
> `std::expected` из C++23 это тот же `Result`.
=== c
int parse_age(const char *text, int *age);
> Возвращают код ошибки, а значение пишут по указателю.
=== go
age, err := parseAge(text)
> Ошибка всегда второй результат, и её проверяют сразу.
=== kotlin
fun parseAge(text: String): Result<Int>
> `Result` есть в библиотеке, но чаще берут `sealed interface`.
=== swift rust
fn parse_age(text: &str) -> Result<u32, String>
> `Result` встроен, а знак `?` или `try` передаёт отказ дальше.
```

```work
Забытый await ловит линтер
Самая частая ошибка в асинхронном коде это промис, которого никто не ждёт: сохранение не удалось, а пользователь увидел «готово». Компилятор замечает не всё, поэтому в typescript-eslint включают `no-floating-promises` и `no-misused-promises`. Это первые два правила, которые добавляют в новый проект.
```

## Что запомнить

- Ожидаемую неудачу возвращай, она должна быть видна в типе.
- В `catch` лежит `unknown`, проверь `instanceof Error`.
- `never` в `default` напомнит о забытом случае.
