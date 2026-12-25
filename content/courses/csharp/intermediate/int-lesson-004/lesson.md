# Boxing

Ты увидишь, что происходит, когда число кладут в переменную типа `object`.

## Архив Горизонта

Старый журнал станции складывал всё подряд в массив `object[]`. Иона пытается сложить показания, а программа падает.

## Число в коробке

```csharp run
int number = 5;
object box = number;
number = 9;
Console.WriteLine(box);
Console.WriteLine(number);
```

```text output
5
9
```

Значение скопировано в новый объект — это и есть boxing. Достать его обратно (unboxing) можно только тем же типом.

```csharp run crash
object box = 5;
long value = (long)box;
Console.WriteLine(value);
```

Внутри лежит `int`, а просят `long`: будет `InvalidCastException`. Сначала `(int)box`, потом преобразование.

## Проверить и достать

```csharp run
object[] log = { 3, "стоп", 4 };
int sum = 0;
foreach (object item in log)
{
    if (item is int number) sum += number;
}
Console.WriteLine(sum);
```

```text output
7
```

`is int number` проверяет тип и сразу достаёт значение. Обобщённые коллекции вроде `List<int>` обходятся без коробок.

```quiz csi-q-007
Что происходит при `object o = 42;`?
- [x] Значение копируется в новый объект
- [ ] `o` начинает ссылаться на переменную
- [ ] Число превращается в строку
> Коробка хранит копию.
```

```fill csi-q-008
Достань число из коробки.
---
object box = 12;
int value = [[(int)|(long)|int]]box;
Console.WriteLine(value);
> Распаковывают ровно тем типом, который положили.
```

## Что запомнить

- Значимый тип в `object` копируется в новый объект.
- Распаковка требует того же типа.
- `is` безопаснее приведения, `List<T>` не упаковывает.

Подробнее: [boxing и unboxing](https://learn.microsoft.com/dotnet/csharp/programming-guide/types/boxing-and-unboxing).
