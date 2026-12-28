# Nullable-типы и операторы ?. и ??

Ноль градусов и «датчик молчит» — разные вещи. В C# отсутствие значения записывают словом `null`, и для работы с ним есть короткие операторы.

## Архив Горизонта

Ночью один датчик отключился, а в отчёте стоит ноль. Утром из-за этого нуля едва не включили обогрев всего района.

## Число, которого может не быть

Знак `?` после типа разрешает хранить `null`. `HasValue` отвечает, есть ли значение, а `Value` его достаёт.

```csharp run
int? north = 0;
int? east = null;

Console.WriteLine(north.HasValue);
Console.WriteLine(east.HasValue);
Console.WriteLine(north.Value + 5);
```

```text output
True
False
5
```

Прочитать `Value`, когда значения нет, нельзя: программа остановится.

```csharp run crash
int? east = null;
Console.WriteLine(east.Value);
```

## Запасное значение

`a ?? b` возвращает `a`, если значение есть, иначе `b`.

```csharp run
int? saved = null;
int? measured = 18;

Console.WriteLine(saved ?? 20);
Console.WriteLine(measured ?? 20);
```

```text output
20
18
```

## Обращение, которое не падает

У пустой ссылки нельзя спросить длину. `?.` сначала проверяет ссылку: если там `null`, результат тоже `null`.

```csharp run
string? note = null;
string? title = "gate";

Console.WriteLine(note?.Length ?? 0);
Console.WriteLine(title?.Length ?? 0);
```

```text output
0
4
```

```predict csj-q-009
Что выведет программа?
---
int? a = null;
int? b = 0;
Console.WriteLine(a ?? 7);
Console.WriteLine(b ?? 7);
= 7
= 0
> Ноль — это настоящее значение, поэтому запасное не понадобилось.
```

```quiz csj-q-010
Когда лучше взять `int?`, а не `int`?
- [ ] Когда число может быть отрицательным
- [x] Когда данных может не быть и это важно показать
- [ ] Когда число очень большое
> `int?` отличает «ноль» от «неизвестно». Для больших чисел есть `long`.
```

## Что запомнить

- `int?` хранит число или `null`.
- `??` даёт запасное значение, `?.` безопасно обращается к объекту.
- Перед `Value` убедись, что значение есть.
