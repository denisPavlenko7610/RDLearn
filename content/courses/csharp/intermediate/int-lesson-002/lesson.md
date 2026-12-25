# Копирование структур

Ты разберёшься, почему изменённая структура иногда «не сохраняется».

## Архив Горизонта

Рен поправил показания датчика в списке, а на пульте всё по-старому. Датчик описан структурой, и менял Рен, оказывается, копию.

## Структура копируется целиком

```csharp run
Point a = new Point { X = 1 };
Point b = a;
b.X = 5;
Console.WriteLine(a.X);
Console.WriteLine(b.X);

struct Point { public int X; }
```

```text output
1
5
```

Замени `struct` на `class`, и первая строка покажет `5`.

## Копия в методе и в списке

Метод тоже получает копию структуры. Чтобы изменения остались, верни результат и сохрани его.

```csharp run
Sensor[] sensors = new Sensor[1];
Sensor copy = sensors[0];
copy.Value = 7;
Console.WriteLine(sensors[0].Value);
sensors[0] = copy;
Console.WriteLine(sensors[0].Value);

struct Sensor { public int Value; }
```

```text output
0
7
```

```quiz csi-q-003
`var p = list[0];` для списка структур. Что такое `p`?
- [x] Копия элемента
- [ ] Ссылка на элемент
- [ ] Ссылка на весь список
> Изменения `p` попадут в список только после `list[0] = p;`.
```

```predict csi-q-004
Здесь `(Level: 1, Name: "A")` — кортеж: два значения в одной переменной. Что выведет программа?
---
var a = (Level: 1, Name: "A");
var b = a;
b.Level = 2;
Console.WriteLine(a.Level);
= 1
> Кортеж — тоже значимый тип.
```

## Сломай и почини

Заряд должен вырасти, а печатается 0. Допиши сохранение результата: `unit = Charge(unit);`.

```csharp run
Unit unit = new Unit();
Charge(unit);
Console.WriteLine(unit.Power);

static Unit Charge(Unit u) { u.Power += 10; return u; }
struct Unit { public int Power; }
```

```text output
0
```

## Что запомнить

- `=` и передача в метод копируют структуру.
- Изменённую копию нужно сохранить обратно.
- Маленькие неизменяемые структуры безопаснее всего.

Подробнее: [struct](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/struct).
