# Данные снаружи: проверь и только потом верь

Типы проверяют твой код. А ответ сервера, файл и форма пришли снаружи, и компилятор их никогда не видел.

## Архив Горизонта

Кай получил радиограмму: «Прибываем в 25:70». По бланку время указано, графа заполнена. Встречать никто не поехал.

## as это не проверка

```typescript run crash
interface Ship { name: string; crew: string[] }

const text = '{"name": "Чайка"}';
const ship = JSON.parse(text) as Ship;
console.log(ship.crew.length);
```

Компилятор поверил слову `as`, и ошибка нашлась уже в пути. Честный тип для ответа `JSON.parse` это `unknown`.

## Функция, которая отвечает за тип

```typescript run
interface Ship { name: string; crew: string[] }

function isShip(value: unknown): value is Ship {
    return (
        typeof value === 'object' && value !== null &&
        'name' in value && typeof value.name === 'string' &&
        'crew' in value && Array.isArray(value.crew) && value.crew.every(person => typeof person === 'string')
    );
}

for (const text of ['{"name": "Чайка", "crew": ["Кай"]}', '{"name": "Кит"}', '42']) {
    const data: unknown = JSON.parse(text);
    console.log(isShip(data) ? `${data.name}, экипаж ${data.crew.length}` : 'это не корабль');
}
```

```text output
Чайка, экипаж 1
это не корабль
это не корабль
```

**`value is Ship`** говорит: если функция вернула `true`, значение можно считать кораблём. После неё `data.name` доступен без `as`. Такую функцию называют **защитником типа** (type guard).

```quiz ts-q-131
Что будет, если защитник вернёт `true` не проверив?
- [x] Компилятор поверит, и ошибка всплывёт во время работы
- [ ] Компилятор заметит обман
- [ ] Программа не соберётся
> Внутри защитника отвечаешь ты. Зато это одно место, а не сто.
```

## Проверить или остановиться

```typescript run
function assertText(value: unknown, name: string): asserts value is string {
    if (typeof value !== 'string') throw new Error(`${name}: нужен текст`);
}

const settings: Record<string, unknown> = {city: 'Горизонт'};
const {city} = settings;

assertText(city, 'city');
console.log(city.toUpperCase());
```

```text output
ГОРИЗОНТ
```

**`asserts value is string`** не возвращает ответ, а бросает ошибку. После вызова тип уже сужен.

```pairs
Что выбрать?
Данные могут не подойти, и это обычное дело = value is Ship
Без этих данных работать нельзя = asserts value is Ship
Проверить одно простое значение = typeof value === 'number'
Проверить двадцать полей ответа = Схема Zod или Valibot
> Чем больше полей, тем охотнее проверку поручают библиотеке.
```

```compare typescript
function isShip(value: unknown): value is Ship { return typeof value === 'object' && value !== null && 'name' in value; }
=== csharp
var ship = JsonSerializer.Deserialize<Ship>(text);
> Разбор сам проверит типы полей и бросит исключение. Тип там существует и во время работы.
=== java
var ship = mapper.readValue(text, Ship.class);
> Так же: класс известен программе, и библиотека по нему сверяется.
=== python
ship = Ship.model_validate_json(text)
> Pydantic проверяет по описанию класса. Для своих проверок есть `TypeGuard`.
=== javascript
if (typeof data?.name !== 'string') throw new Error('это не корабль');
> Проверка та же, но она ничего не говорит редактору.
=== cpp c
if (!doc["name"].is_string()) return std::nullopt;
> Поля проверяют и перекладывают в структуру вручную.
=== go
err := json.Unmarshal(data, &ship)
> Отсутствующее поле молча станет пустым, проверять его нужно отдельно.
=== kotlin swift rust
val ship = Json.decodeFromString<Ship>(text)
> Разбор создаётся по типу при сборке и сам отвергает неподходящее.
=== php
$ship = json_decode($text, flags: JSON_THROW_ON_ERROR);
> Получишь массив или объект без проверки полей.
```

```work
Проверяют на границе
Данные проверяют один раз: там, где они вошли в программу. Дальше внутри им верят. Схему пишут на Zod, Valibot или ArkType, а тип получают из неё: `type Ship = z.infer<typeof shipSchema>`. Так описание и проверка не могут разойтись. Ту же схему отдают форме, и ошибки появляются у нужных полей.
```

## Что запомнить

- `as` не проверяет, а просит поверить.
- `value is Тип` превращает проверку в знание для компилятора.
- Проверяй на входе, внутри верь.
