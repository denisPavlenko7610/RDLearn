# Атрибуты: пометить и найти

Метка над методом сама ничего не делает. Делает тот, кто её прочитает.

## Архив Горизонта

Список команд пульта поддерживали руками, и две команды оказались «невидимыми».

## Свой атрибут

```csharp run
using System.Linq;
using System.Reflection;

var methods = typeof(Panel).GetMethods(BindingFlags.Public | BindingFlags.Static)
    .Select(m => (m.Name, Command: m.GetCustomAttribute<CommandAttribute>()))
    .Where(m => m.Command is not null)
    .OrderBy(m => m.Command!.Text, StringComparer.Ordinal);
foreach (var method in methods)
    Console.WriteLine($"{method.Command!.Text} -> {method.Name}");

[AttributeUsage(AttributeTargets.Method)]
class CommandAttribute(string text) : Attribute
{
    public string Text { get; } = text;
}

class Panel
{
    [Command("start")]
    public static void Start() { }

    [Command("stop")]
    public static void Stop() { }

    public static void Helper() { }
}
```

```text output
start -> Start
stop -> Stop
```

Атрибут сам ничего не делает: это метаданные, которые кто-то читает. `AttributeUsage` ограничивает, где его можно ставить.

```quiz csa-q-501
Что делает атрибут сам по себе?
- [x] Ничего, это метаданные
- [ ] Выполняет метод при запуске
- [ ] Проверяет типы
> Поведение появляется у кода, который его читает.
```

## Отсутствие атрибута

`GetCustomAttribute` возвращает null, если метка не стоит. Такие члены пропускают.

```quiz csa-q-502
Что вернёт GetCustomAttribute, если метки нет?
- [x] null
- [ ] Пустой атрибут
- [ ] Исключение
> Проверяй на `null`.
```

```order csa-q-503
Как метка `[Command("start")]` превращается в команду пульта?
1. компилятор записал атрибут в описание метода
2. программа перебрала методы типа
3. GetCustomAttribute вернул метку или null
4. текст команды и метод попали в словарь
5. пульт нашёл метод по введённому тексту
> Без второго шага метка так и осталась бы записью в описании.
```

## Ограничения

Чтение атрибутов через отражение стоит времени: результат кэшируют. Для обрезанных приложений набор типов фиксируют генератором кода.

```work
Метка сама ничего не делает
Поставили `[Authorize]`, а проверки нет: забыли включить того, кто метки читает. Это главная ловушка атрибутов. Поэтому тест проверяет не наличие метки, а поведение: гость без входа получает отказ.
```

## Что запомнить

- Атрибут — данные о коде.
- Отсутствие метки — null.
- Результат поиска кэшируют.
