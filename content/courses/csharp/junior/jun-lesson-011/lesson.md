# Параметры методов: ref, out, params

Метод получает копии чисел, и его изменения наружу не выходят. Когда нужно иначе, это прямо записывают в параметрах.

## Архив Горизонта

Мира разбирает общий набор методов станции. Один возвращает среднее, но теряет признак ошибки. Другой требует семь параметров, из которых важны два.

## Вернуть два ответа

`out` означает: метод обязан записать сюда значение. Так устроен знакомый `TryParse`.

```csharp run
if (TryDivide(10, 4, out double result))
{
    Console.WriteLine(result);
}

Console.WriteLine(TryDivide(10, 0, out _));

static bool TryDivide(double a, double b, out double result)
{
    result = 0;
    if (b == 0) return false;
    result = a / b;
    return true;
}
```

```text output
2.5
False
```

`out _` говорит, что само значение здесь не нужно.

## Изменить переменную снаружи

`ref` передаёт саму переменную, а не копию. Слово пишут и в методе, и в вызове, чтобы изменение не было сюрпризом.

```csharp run
int energy = 50;

AddCopy(energy);
Console.WriteLine(energy);

AddRef(ref energy);
Console.WriteLine(energy);

static void AddCopy(int value) { value += 10; }
static void AddRef(ref int value) { value += 10; }
```

```text output
50
60
```

Обычно проще вернуть новое значение через `return`. `ref` нужен редко.

```quiz csj-q-021
Чем `out` отличается от `ref`?
- [x] `out` метод обязан заполнить, а начальное значение не нужно
- [ ] `out` работает быстрее
- [ ] `ref` нельзя менять внутри метода
> `ref` получает переменную с готовым значением и может её изменить. `out` только возвращает результат.
```

## Необязательные параметры и params

Параметр со значением по умолчанию можно не передавать. `params` принимает сколько угодно значений.

```csharp run
Console.WriteLine(Label("A7"));
Console.WriteLine(Label("A7", "repair"));
Console.WriteLine(Sum(1, 2, 3));
Console.WriteLine(Sum());

static string Label(string name, string state = "ready") => $"{name}: {state}";

static int Sum(params int[] values)
{
    int sum = 0;
    foreach (int value in values) sum += value;
    return sum;
}
```

```text output
A7: ready
A7: repair
6
0
```

```predict csj-q-022
Что выведет программа?
---
Console.WriteLine(Power(3));
Console.WriteLine(Power(3, 3));

static int Power(int number, int times = 2)
{
    int result = 1;
    for (int i = 0; i < times; i++) result *= number;
    return result;
}
= 9
= 27
> В первом вызове `times` взял значение по умолчанию, то есть 2.
```

## Что запомнить

- `out` возвращает дополнительный результат, `ref` меняет переменную вызывающего кода.
- Значение по умолчанию делает параметр необязательным.
- `params` собирает переданные значения в массив.
