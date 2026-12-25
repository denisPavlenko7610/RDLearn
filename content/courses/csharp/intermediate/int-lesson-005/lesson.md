# Неизменяемость

Ты научишься делать объекты, которые не меняют после создания.

## Архив Горизонта

Кто-то из служб изменил общий объект настроек, и остальные станции узнали об этом слишком поздно. Мира предлагает запретить правки задним числом.

## Только чтение после создания

```csharp run
var config = new Config { Name = "Север", Limit = 40 };
Console.WriteLine(config.Limit);

class Config
{
    public string Name { get; init; } = "";
    public int Limit { get; init; }
}
```

```text output
40
```

`init` разрешает задать свойство при создании. Строка `config.Limit = 50;` после этого не скомпилируется. Проверь: запусти пример, а потом задай лимит 50 сразу при создании и убери вторую строку.

```csharp run broken
var config = new Config { Limit = 40 };
config.Limit = 50;

class Config { public int Limit { get; init; } }
```

## Новая версия вместо правки

```csharp run
var old = new Config("Север", 40);
var next = old with { Limit = 50 };
Console.WriteLine(old.Limit);
Console.WriteLine(next.Limit);
Console.WriteLine(next.Name);

record Config(string Name, int Limit);
```

```text output
40
50
Север
```

`with` делает копию record и меняет только названные свойства. Копия неглубокая: если внутри лежит список, он общий.

```quiz csi-q-009
У record есть свойство-список. Что сделает `with` с этим списком?
- [x] Обе записи будут ссылаться на один список
- [ ] Список скопируется целиком
- [ ] Список очистится
> `with` копирует ссылку.
```

```predict csi-q-010
Что выведет программа?
---
var a = new R(1);
var b = a with { N = 2 };
Console.WriteLine(a.N);
record R(int N);
= 1
> Исходная запись не изменилась.
```

## Что запомнить

- `init` запрещает менять свойство после создания.
- `with` создаёт изменённую копию record.
- Неизменяемость внешнего объекта не защищает вложенный список.

Подробнее: [records](https://learn.microsoft.com/dotnet/csharp/language-reference/builtin-types/record).
