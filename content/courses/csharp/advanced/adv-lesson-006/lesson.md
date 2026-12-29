# Nullable-анализ в своём API

Ты научишься подсказывать компилятору, когда результат твоего метода не равен null.

## Архив Горизонта

Поиск смены вернул успех, а компилятор всё равно предупреждал о null. Команда привыкла гасить предупреждения знаком `!` и пропустила настоящий сбой.

## Что анализ знает и чего не знает

`string?` означает, что в переменной может быть `null`, а `string` — что не должно. Это подсказки компилятору: во время работы программы они ничего не проверяют.

```csharp run
#nullable enable
string name = null!;
Console.WriteLine(name is null);
```

```text output
True
```

Оператор `!` только заставляет анализ замолчать. Значение остаётся тем же.

```quiz csa-q-061
Что делает оператор ! после выражения?
- [x] Отключает предупреждение анализа
- [ ] Заменяет null пустым значением
- [ ] Бросает исключение при null
> Во время выполнения он ничего не делает.
```

## Атрибут NotNullWhen

```csharp run
#nullable enable
using System.Collections.Generic;
using System.Diagnostics.CodeAnalysis;

var shifts = new Dictionary<int, string> { [7] = "Мира" };
if (TryFind(shifts, 7, out string? name))
{
    Console.WriteLine(name.Length);
}

static bool TryFind(Dictionary<int, string> map, int id, [NotNullWhen(true)] out string? value)
    => map.TryGetValue(id, out value);
```

```text output
4
```

Параметр объявлен как `string?`, потому что при неудаче он пуст. Атрибут добавляет обещание: если метод вернул `true`, значение не `null`. Внутри `if` предупреждения не будет, и `!` не нужен.

## Проверка, после которой null невозможен

```csharp run
#nullable enable
using System.Diagnostics.CodeAnalysis;

string? input = "насос";
Require(input);
Console.WriteLine(input.Length);

static void Require([NotNull] string? value)
{
    if (value is null)
        throw new ArgumentNullException(nameof(value));
}
```

```text output
5
```

`[NotNull]` говорит: если метод завершился, аргумент не `null`. Так работают собственные проверки, вроде `ArgumentNullException.ThrowIfNull`.

```quiz csa-q-062
Что обещает [NotNullWhen(true)] у out-параметра?
- [x] При результате true значение не null
- [ ] Параметр никогда не бывает null
- [ ] Метод всегда возвращает true
> При false значение может отсутствовать.
```

## Ограничения

Атрибуты — это обещания, и компилятор верит им на слово. Если метод обещает не-null и нарушает это, ошибка проявится позже. Данные извне (JSON, файл) анализ не проверяет, их проверяют явно.

## Что запомнить

- Аннотации не проверяют значения во время работы.
- Атрибуты описывают договор твоего метода.
- `!` скрывает предупреждение, а не проблему.
