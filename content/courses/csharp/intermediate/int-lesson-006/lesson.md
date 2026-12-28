# Nullable-числа: сравнения и расчёты

`int?` хранит число или пустоту. Интереснее всего то, что происходит, когда пустота попадает в формулу или в условие.

## Архив Горизонта

Четыре станции прислали температуру, одна промолчала. В сводке у молчащей станции стоит ноль, и дежурные уже везут туда обогреватели.

## Пустота проходит через формулу

```csharp run
int? north = 12;
int? south = null;

Console.WriteLine((north + 5).HasValue);
Console.WriteLine((south + 5).HasValue);
Console.WriteLine((south + 5) ?? -1);
```

```text output
True
False
-1
```

Если хотя бы один участник формулы пуст, пуст и результат. Ошибки не будет, поэтому пропуск легко не заметить. Запасное значение подставляют там, где пустота уже должна закончиться: перед выводом или записью.

## Сравнение с пустотой

```csharp run
int? pressure = null;

Console.WriteLine(pressure > 100);
Console.WriteLine(pressure <= 100);
Console.WriteLine(pressure == null);
```

```text output
False
False
True
```

Оба сравнения дали `False`. Поэтому `!(pressure > 100)` и `pressure <= 100` для nullable-числа — разные условия. Первое истинно и для молчащего датчика.

```quiz csi-q-011
`int? level = null;` Какое условие пропустит молчащий датчик как исправный?
- [x] `!(level < 10)`
- [ ] `level >= 10`
- [ ] `level is int value && value >= 10`
> `level < 10` ложно, отрицание делает его истинным. Два других условия требуют настоящего числа.
```

## Достать значение

`.Value` у пустой переменной бросает `InvalidOperationException`. Образец `is int value` проверяет и достаёт число одним действием.

```csharp run
int?[] readings = { 4, null, 9 };

foreach (int? reading in readings)
{
    Console.WriteLine(reading is int value ? $"{value * 2}" : "no signal");
}
```

```text output
8
no signal
18
```

```predict csi-q-012
Что выведет программа?
---
int? a = null;
int? b = null;
Console.WriteLine(a == b);
Console.WriteLine(a >= b);
= True
= False
> `==` умеет сравнивать пустоту с пустотой. `>=` требует двух чисел и без них отвечает `False`.
```

## Что запомнить

- Пустой участник делает пустым весь расчёт.
- `<`, `>`, `<=`, `>=` с пустотой всегда дают `False`.
- `is int value` проверяет и достаёт число сразу.
