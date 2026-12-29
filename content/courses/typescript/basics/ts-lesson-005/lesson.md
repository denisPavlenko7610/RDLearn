# Типы функций

Функцию передают как значение: обработчику, сортировке, таймеру. Значит, и у неё есть тип.

## Архив Горизонта

Сэм передал рецепт сменщику: «возьми что-нибудь и приготовь». Сменщик взял чайник и приготовил чайник. Теперь в рецептах пишут, что берут и что получится.

## Функция как значение

```typescript run
type Discount = (price: number) => number;

const half: Discount = price => price / 2;
const minusTen: Discount = price => Math.max(0, price - 10);

function apply(prices: number[], discount: Discount): number[] {
    return prices.map(discount);
}

console.log(apply([100, 8], half), apply([100, 8], minusTen));
```

```text output
[ 50, 4 ] [ 90, 0 ]
```

Тип функции пишут стрелкой: `(price: number) => number`. Внутри `half` параметр подписывать не нужно, компилятор уже знает его из `Discount`.

## Параметров бывает меньше

```typescript run
function greet(name: string, greeting = 'Привет', ...titles: string[]): string {
    return [`${greeting}, ${name}`, ...titles].join(', ');
}

function log(message: string, place?: string): void {
    console.log(place ? `[${place}] ${message}` : message);
}

log(greet('Кай'));
log(greet('Мира', 'Доброй ночи', 'диспетчер', 'капитан'), 'эфир');
```

```text output
Привет, Кай
[эфир] Доброй ночи, Мира, диспетчер, капитан
```

- `greeting = 'Привет'`: запасное значение, тип выведен.
- `place?: string`: можно не передавать, внутри это `string | undefined`.
- `...titles: string[]`: сколько угодно строк.
- **`void`**: результата нет, и пользоваться им не стоит.

```quiz ts-q-051
Ожидают `(name: string, index: number) => void`, а передали `name => console.log(name)`. Подойдёт?
- [x] Да: лишний аргумент можно не принимать
- [ ] Нет, параметров должно быть два
- [ ] Нет, `console.log` что-то возвращает
> Так работает каждый `forEach`: он передаёт и индекс, но мало кто его берёт. Наоборот нельзя: требовать больше, чем дадут.
```

## Один вызов, разные ответы

Иногда результат зависит от того, что передали. Тогда над функцией пишут **перегрузки**: список разрешённых вызовов.

```typescript run
function find(id: number): string;
function find(ids: number[]): string[];
function find(input: number | number[]): string | string[] {
    const read = (id: number) => `Док ${id}`;
    return Array.isArray(input) ? input.map(read) : read(input);
}

console.log(find(3).toUpperCase());
console.log(find([1, 2]).length);
```

```text output
ДОК 3
2
```

Без перегрузок `find(3)` был бы «строкой или массивом», и `toUpperCase` компилятор бы не пропустил.

```bug
Какая строка не подходит под подпись?
---
type Handler = (event: string) => void;
const a: Handler = event => console.log(event);
const b: Handler = () => {};
const c: Handler = (event, time: number) => console.log(event, time); <-
> Обработчику дадут только `event`. Второй параметр взять неоткуда.
```

```compare typescript
type Discount = (price: number) => number;
=== csharp
Func<decimal, decimal> half = price => price / 2;
> `Func` последним типом называет результат, а функция без результата это `Action`.
=== java
UnaryOperator<Double> half = price -> price / 2;
> Тип функции это интерфейс с одним методом.
=== python
Discount = Callable[[float], float]
> Сначала список параметров, потом результат.
=== javascript
const half = price => price / 2;
> Функция та же, но что она ждёт, видно только из кода.
=== cpp
std::function<double(double)> half = [](double price) { return price / 2; };
> Сначала результат, потом параметры.
=== c
double (*half)(double);
> Указатель на функцию, без памяти о том, что было вокруг.
=== go
type Discount func(price float64) float64
> Почти то же самое.
=== kotlin swift
typealias Discount = (Double) -> Double
> Стрелка другая, мысль та же.
=== rust
type Discount = fn(f64) -> f64;
> Для замыканий пишут трейты `Fn`, `FnMut`, `FnOnce`.
=== php
fn (float $price): float => $price / 2
> Тип для подписи один на всех: `callable` или `Closure`.
```

```work
Перегрузки берут последними
Чаще хватает объединения или обобщения: их проще читать и проверять. Перегрузки хороши в библиотеках, где один вызов обслуживает разные случаи, как `document.createElement('a')`. И ещё: вместо пяти параметров подряд передают один объект. `open({wide: true, title})` читается, а `open(true, false, title)` приходится угадывать.
```

## Что запомнить

- Тип функции: `(параметры) => результат`.
- `?` и значение по умолчанию делают параметр необязательным.
- Функция может принять меньше параметров, чем ей дают.
