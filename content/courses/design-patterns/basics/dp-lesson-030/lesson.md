# Template Method

Ты научишься задавать порядок шагов в базовом классе и менять отдельные шаги в наследниках.

## Архив Горизонта

Два импорта отличались только разбором строки, но проверку в одном из них забыли вызвать.

## Скелет алгоритма

```csharp run
foreach (var importer in new Importer[] { new CsvImporter(), new PipeImporter() })
    Console.WriteLine(importer.Run(importer is CsvImporter ? "a,b" : "a|b|c"));

abstract class Importer
{
    public string Run(string data)
    {
        if (data.Length == 0)
            return "пусто";
        var parts = Parse(data);
        return Save(parts);
    }

    protected abstract string[] Parse(string data);

    protected virtual string Save(string[] parts) => $"сохранено {parts.Length}";
}

class CsvImporter : Importer
{
    protected override string[] Parse(string data) => data.Split(',');
}

class PipeImporter : Importer
{
    protected override string[] Parse(string data) => data.Split('|');
}
```

```text output
сохранено 2
сохранено 3
```

`Run` не виртуальный: порядок шагов наследник изменить не может.

```quiz dp-q-301
Кто задаёт порядок шагов?
- [x] Базовый класс
- [ ] Каждый наследник по-своему
- [ ] Вызывающий код
> Наследники меняют только отдельные шаги.
```

```text
Run: проверка → Parse (абстрактный) → Save (можно переопределить)
```

## Компромисс

Наследование связывает крепко. Если шаги независимы, передай их функциями: это проще проверять.

```quiz dp-q-302
Зачем метод Run не делают виртуальным?
- [x] Чтобы наследник не нарушил порядок
- [ ] Чтобы он быстрее работал
- [ ] Иначе нельзя наследовать
> Обязательные этапы защищены.
```

## Что запомнить

- Скелет в базовом классе.
- Меняются только шаги.
- Функции — более лёгкая замена.
