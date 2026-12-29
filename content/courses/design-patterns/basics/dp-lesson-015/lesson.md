# Bridge

Ты научишься развести две оси изменений, чтобы классы не перемножались.

## Архив Горизонта

Круг на экране, круг в файле, квадрат на экране, квадрат в файле: каждая новая фигура или вывод добавляли целый ряд классов.

## Перемножение

```csharp
class ScreenCircle; class FileCircle;
class ScreenSquare; class FileSquare;
// треугольник — ещё два класса, печать — ещё по одному на фигуру
```

## Мост между осями

Фигура **содержит** способ рисования.

```csharp run
Shape[] shapes =
{
    new Circle(new Screen()),
    new Square(new FileOutput())
};
foreach (var shape in shapes)
    Console.WriteLine(shape.Draw());

interface IRenderer
{
    string Render(string what);
}

class Screen : IRenderer
{
    public string Render(string what) => $"на экране: {what}";
}

class FileOutput : IRenderer
{
    public string Render(string what) => $"в файл: {what}";
}

abstract class Shape(IRenderer renderer)
{
    protected abstract string Name { get; }
    public string Draw() => renderer.Render(Name);
}

class Circle(IRenderer renderer) : Shape(renderer)
{
    protected override string Name => "круг";
}

class Square(IRenderer renderer) : Shape(renderer)
{
    protected override string Name => "квадрат";
}
```

```text output
на экране: круг
в файл: квадрат
```

Фигур и рендереров теперь складывают, а не перемножают: 2 + 2 вместо 2 × 2.

```quiz dp-q-151
Что разводит Bridge?
- [x] Две независимые оси изменений
- [ ] Чтение и запись одного файла
- [ ] Два потока выполнения
> Каждая ось растёт сама.
```

```text
Shape ◇— IRenderer ← Screen, FileOutput
  ↑
Circle, Square
```

## Компромисс

Если одна из осей никогда не меняется, мост лишний. Замечай его, когда названия классов начинают выглядеть как произведение двух слов.

```quiz dp-q-152
Какой признак подсказывает мост?
- [x] Классы вида ЭкранКруг, ФайлКруг
- [ ] Один класс с тремя методами
- [ ] Один интерфейс с одной реализацией
> Названия перемножают два понятия.
```

## Что запомнить

- Две оси — два набора классов.
- Связь через содержимое объекта.
- Без двух осей паттерн не нужен.
