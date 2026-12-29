# Dependency Injection

Ты научишься передавать зависимости в конструктор и проверять код со временем.

## Архив Горизонта

Проверка пропусков проходила утром и падала вечером: срок действия брали из системных часов.

## Скрытые часы

```csharp
bool IsValid(Pass pass) => pass.Until > DateTime.Now; // ответ зависит от момента запуска
```

## Часы как зависимость

```csharp run
var clock = new FixedClock(new DateTime(2026, 1, 10));
var checker = new PassChecker(clock);
Console.WriteLine(checker.IsValid(new DateTime(2026, 2, 1)));
Console.WriteLine(checker.IsValid(new DateTime(2026, 1, 1)));

interface IClock
{
    DateTime Now { get; }
}

class FixedClock(DateTime value) : IClock
{
    public DateTime Now => value;
}

class PassChecker(IClock clock)
{
    public bool IsValid(DateTime until) => until >= clock.Now;
}
```

```text output
True
False
```

В рабочей программе передают настоящие часы, в проверке — неподвижные. В .NET есть готовый `TimeProvider`.

```quiz dp-q-321
Что даёт внедрение часов?
- [x] Проверка не зависит от момента запуска
- [ ] Программа работает быстрее
- [ ] Даты перестают меняться
> Время задают в тесте явно.
```

## Три способа внедрения

Конструктор — для обязательных зависимостей. Свойство — для необязательных. Параметр метода — когда нужно лишь для одного вызова. Контейнер не обязателен: достаточно создать объекты в `Program`.

```quiz dp-q-322
Нужен ли DI-контейнер, чтобы внедрять зависимости?
- [x] Нет, объекты можно собрать вручную
- [ ] Да, без него нельзя
- [ ] Только для тестов
> Контейнер лишь автоматизирует сборку.
```

```text
Program → new PassChecker(new SystemClock())
Проверка → new PassChecker(new FixedClock(...))
```

## Компромисс

Конструктор с восемью параметрами сообщает, что класс делает слишком много.

## Что запомнить

- Зависимости видны в конструкторе.
- Время — тоже зависимость.
- Контейнер не обязателен.
