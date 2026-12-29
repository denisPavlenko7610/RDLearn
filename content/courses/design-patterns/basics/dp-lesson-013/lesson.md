# Singleton и его цена

Ты научишься делать единственный экземпляр и понимать, чем за это платят.

## Архив Горизонта

Тесты проходили по отдельности и падали вместе: все пользовались одним глобальным журналом.

## Потокобезопасный экземпляр

`Lazy<T>` создаёт объект один раз, даже если обращаются несколько потоков.

```csharp run
var a = Clock.Instance;
var b = Clock.Instance;
Console.WriteLine(ReferenceEquals(a, b));
Console.WriteLine(Clock.Created);

class Clock
{
    private static readonly Lazy<Clock> lazy = new(() => new Clock());
    public static Clock Instance => lazy.Value;
    public static int Created { get; private set; }

    private Clock() => Created++;
}
```

```text output
True
1
```

## Что ломается

Глобальное состояние живёт между тестами, а зависимость не видна в конструкторе.

```csharp run
Log.Instance.Count++;
Console.WriteLine(Log.Instance.Count);
Log.Instance.Count++;
Console.WriteLine(Log.Instance.Count);

class Log
{
    public static Log Instance { get; } = new();
    public int Count;
}
```

```text output
1
2
```

Второй «тест» видит следы первого. Передай объект параметром, и каждый получит свой.

```quiz dp-q-131
Чем глобальный Singleton мешает тестам?
- [x] Состояние переходит из теста в тест
- [ ] Он не компилируется в тестах
- [ ] Его нельзя вызвать дважды
> Изоляция пропадает.
```

```text
Плохо: OrderService → Log.Instance (скрыто)
Лучше: OrderService(ILog log) ← Program создаёт один
```

## Важно

Время жизни «singleton» в контейнере внедрения зависимостей — это не тот же паттерн: объект один на приложение, но класс не навязывает это и его легко подменить.

```quiz dp-q-132
Что значит singleton lifetime в DI-контейнере?
- [x] Контейнер отдаёт один экземпляр, а класс об этом не знает
- [ ] Класс с приватным конструктором и статическим полем
- [ ] Экземпляр на каждый запрос
> Единственность обеспечивает сборка, а не класс.
```

## Что запомнить

- `Lazy<T>` даёт потокобезопасное создание.
- Глобальный доступ прячет зависимости.
- Один экземпляр можно получить и без паттерна.
