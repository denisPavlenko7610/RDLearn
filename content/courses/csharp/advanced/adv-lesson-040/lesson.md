# System.Text.Json: свой конвертер

Ты научишься сохранять и читать данные без потерь и менять их вид.

## Архив Горизонта

Сохранение записывало время как вложенный объект, и старая программа не могла его прочитать.

## Туда и обратно

```csharp run
using System.Text.Json;

var save = new Save(2, "alpha");
string json = JsonSerializer.Serialize(save);
Console.WriteLine(json);
var back = JsonSerializer.Deserialize<Save>(json)!;
Console.WriteLine(back == save);

record Save(int Level, string Name);
```

```text output
{"Level":2,"Name":"alpha"}
True
```

Проверка «записал, прочитал, сравнил» называется round-trip. Она ловит потерянные поля.

```quiz csa-q-401
Что проверяет round-trip?
- [x] Что после записи и чтения получены те же данные
- [ ] Что файл маленький
- [ ] Что JSON красиво отформатирован
> Потерянное поле сразу видно.
```

## Свой конвертер

```csharp run
using System.Text.Json;
using System.Text.Json.Serialization;

var options = new JsonSerializerOptions { Converters = { new PointConverter() } };
string json = JsonSerializer.Serialize(new Point(3, 4), options);
Console.WriteLine(json);
Console.WriteLine(JsonSerializer.Deserialize<Point>(json, options));

record Point(int X, int Y);

class PointConverter : JsonConverter<Point>
{
    public override Point Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options)
    {
        var parts = reader.GetString()!.Split(';');
        return new Point(int.Parse(parts[0]), int.Parse(parts[1]));
    }

    public override void Write(Utf8JsonWriter writer, Point value, JsonSerializerOptions options)
        => writer.WriteStringValue($"{value.X};{value.Y}");
}
```

```text output
"3;4"
Point { X = 3, Y = 4 }
```

Конвертер задаёт свой вид значения и читает его обратно тем же правилом.

```quiz csa-q-402
Что должно быть у конвертера?
- [x] Согласованные чтение и запись
- [ ] Только запись
- [ ] Доступ к базе
> Иначе round-trip не сойдётся.
```

## Генерация кода

`[JsonSerializable]` создаёт код сериализации при сборке вместо отражения. Это нужно для обрезанных приложений и Native AOT. На сайте генераторы не работают.

## Ограничения

Данные из чужого файла могут быть неполными или испорченными: проверяйте после чтения и ловите `JsonException`.

## Что запомнить

- Проверяйте round-trip.
- Конвертер должен читать то, что пишет.
- Чужие данные проверяют.
