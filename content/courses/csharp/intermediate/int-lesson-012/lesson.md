# Обобщённые классы

Обобщённым бывает не только метод, но и целый класс: тип выбирают один раз при создании, и все его члены этому следуют.

## Архив Горизонта

Пульт хранит последние показания: пять чисел, пять сообщений, пять координат. Рен начал писать третий одинаковый класс и остановился.

## Класс с местом для типа

```csharp run
var log = new Recent<string>(2);
log.Add("start");
log.Add("scan");
log.Add("stop");
Console.WriteLine(log.Oldest);
Console.WriteLine(log.Count);

class Recent<T>
{
    private readonly T[] items;
    private int next;

    public Recent(int size) => items = new T[size];

    public int Count { get; private set; }

    public T Oldest => items[Count < items.Length ? 0 : next];

    public void Add(T item)
    {
        items[next] = item;
        next = (next + 1) % items.Length;
        if (Count < items.Length) Count++;
    }
}
```

```text output
scan
2
```

`Recent<string>` хранит только строки. Когда место кончается, новая запись ложится поверх самой старой: `% items.Length` возвращает номер к нулю. Такое хранилище называют **кольцевым буфером**.

```quiz csi-q-023
Чем для компилятора являются `Recent<int>` и `Recent<string>`?
- [ ] Одним типом с разными данными
- [x] Двумя разными типами
- [ ] Классом и его наследником
> Присвоить одну переменную другой нельзя: у них разное содержимое.
```

## Превратить одно в другое

Метод класса может добавить свой тип рядом с типом класса.

```csharp run
var charge = new Reading<int>("A7", 40);
Reading<string> text = charge.Map(value => $"{value}%");
Console.WriteLine($"{text.Source}: {text.Value}");

class Reading<T>
{
    public string Source { get; }
    public T Value { get; }

    public Reading(string source, T value)
    {
        Source = source;
        Value = value;
    }

    public Reading<TNew> Map<TNew>(Func<T, TNew> change) => new Reading<TNew>(Source, change(Value));
}
```

```text output
A7: 40%
```

## Статическое поле у каждого своё

```predict csi-q-024
Что выведет программа?
---
Counter<int>.Total++;
Counter<int>.Total++;
Counter<string>.Total++;
Console.WriteLine(Counter<int>.Total);
Console.WriteLine(Counter<string>.Total);
class Counter<T> { public static int Total; }
= 2
= 1
> `Counter<int>` и `Counter<string>` — разные типы, и статические поля у них отдельные.
```

```work
Обёртка ответа
Почти в каждом проекте есть `Page<T>`: список, сколько всего и какая страница. Сделали один раз, и сто экранов листаются одинаково. Другой частый гость это `Result<T>`. А вот `Manager<T>` обычно значит, что имя ещё не нашли.
```

## Что запомнить

- Тип выбирают при создании: `new Recent<string>(2)`.
- Каждый набор типов даёт отдельный тип со своими статическими полями.
- Метод обобщённого класса может добавлять собственные типы.
