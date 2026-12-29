# Валидация внешних данных

Файл сохранения лежит у пользователя, а значит, в нём может оказаться что угодно. Прежде чем верить, проверим.

## Архив Горизонта

Повреждённое сохранение загрузилось наполовину, и уровень кислорода стал отрицательным.

## Разбор может не удаться

```csharp run
using System.Text.Json;

foreach (string text in new[] { """{"Level":3}""", "{oops" })
{
    try
    {
        var save = JsonSerializer.Deserialize<Save>(text)!;
        Console.WriteLine(save.Level);
    }
    catch (JsonException)
    {
        Console.WriteLine("повреждено");
    }
}

record Save(int Level);
```

```text output
3
повреждено
```

Неверный синтаксис даёт `JsonException`. Но даже верный JSON может нарушать правила программы.

```quiz csa-q-421
Что гарантирует успешный разбор JSON?
- [x] Только верный синтаксис и типы
- [ ] Что все значения осмысленны
- [ ] Что все поля присутствуют
> Правила предметной области проверяют отдельно.
```

## Пропавшие поля

```csharp run
using System.Text.Json;

var save = JsonSerializer.Deserialize<Save>("{}")!;
Console.WriteLine(save.Level);
Console.WriteLine(save.Name is null);

record Save(int Level, string Name);
```

```text output
0
True
```

Отсутствующее поле получает значение по умолчанию: ноль или null. Если поле обязательно, требуй его (`[JsonRequired]` или `required`) и проверяй диапазон.

```quiz csa-q-422
Что получит int-поле, которого нет в JSON?
- [x] 0
- [ ] -1
- [ ] Исключение всегда
> Обязательность надо задать явно.
```

```csharp run crash
using System.Text.Json;

var save = JsonSerializer.Deserialize<Save>("""{"Level":3}""");
Console.WriteLine(save);

record Save
{
    public required string Name { get; init; }
    public int Level { get; init; }
}
```

Слово `required` превращает пропажу поля в понятную ошибку: в тексте исключения названо `Name`. Добавь имя в JSON, и разбор пройдёт.

```pairs csa-q-423
Соедини проблему и то, что её ловит.
лишняя запятая в тексте = JsonException при разборе
нет обязательного имени = required
уровень 500 при пределе 10 = своя проверка после разбора
> Разборщик знает о форме данных, а о смысле знаешь только ты.
```

## Всё или ничего

Сначала прочитай и проверь всё целиком, и только потом применяй. Частично загруженное состояние труднее исправить.

## Ограничения

Данные из сети и файлов ограничивай по размеру и глубине: крупный или вложенный вход может занять память и время.

## Что запомнить

- Лови `JsonException`.
- Проверяй диапазоны и обязательные поля.
- Применяй только проверенное.
