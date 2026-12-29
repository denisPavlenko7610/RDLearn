# Отражение: читать тип во время работы

Программа может рассматривать саму себя: какие у типа свойства, как они называются, что в них лежит.

## Архив Горизонта

Отчёт перечислял поля вручную, и новое свойство забыли добавить.

## Свойства объекта

```csharp run
using System.Reflection;

var sensor = new Sensor("N-1", 5);
foreach (PropertyInfo property in typeof(Sensor).GetProperties())
    Console.WriteLine($"{property.Name}={property.GetValue(sensor)}");

record Sensor(string Code, int Value);
```

```text output
Code=N-1
Value=5
```

`Type` хранит описание типа. Порядок свойств обычно совпадает с объявлением, но полагаться на это как на договор не стоит.

```quiz csa-q-491
Что возвращает typeof(T).GetProperties()?
- [x] Описания открытых свойств
- [ ] Значения всех объектов
- [ ] Исходный код класса
> Значения берут из конкретного объекта.
```

## Отсутствующий член

```csharp run
var property = typeof(Box).GetProperty("Weight");
Console.WriteLine(property is null ? "нет такого свойства" : property.Name);

class Box
{
    public int Size { get; set; }
}
```

```text output
нет такого свойства
```

Если имени нет, методы возвращают null. Это нужно проверить.

```quiz csa-q-492
Что вернёт GetProperty для имени, которого нет?
- [x] null
- [ ] Пустую строку
- [ ] Исключение всегда
> Проверь результат до использования.
```

```predict csa-q-493
Свойство закрытое. Что напечатает программа?
---
Console.WriteLine(typeof(Safe).GetProperties().Length);
Console.WriteLine(typeof(Safe).GetProperty("Code") is null);

class Safe
{
    public string Name { get; set; } = "";
    private int Code { get; set; } = 7;
}
= 1
= True
> Без флагов видны только открытые члены. Закрытые ищут с `BindingFlags.NonPublic | BindingFlags.Instance`, и делать это с чужими типами не стоит.
```

## Цена и обрезка

Отражение медленнее прямого обращения, поэтому найденные описания кэшируют. При обрезке и Native AOT неиспользуемые члены могут удалить, и отражение их не найдёт.

## Ограничения

Не используй отражение, чтобы обойти приватность чужого типа: это ломается при обновлениях.

## Что запомнить

- Описание типа берут у `Type`.
- Отсутствие проверяют на null.
- Помни о цене и обрезке.
