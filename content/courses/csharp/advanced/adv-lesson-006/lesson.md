# Nullable-анализ в своём API

Компилятор предупреждает о возможном `null`, но о договорах твоих методов он знает только то, что ты ему сказал.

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

```bug csa-q-063
Компилятор молчит, а программа падает с NullReferenceException. Какая строка его обманула?
---
static bool TryFind(int id, [NotNullWhen(true)] out string? name)
{
    name = id == 7 ? "Мира" : null;
    return true; <-
}
> Метод обещал: при `true` имя не `null`, и сам нарушил обещание. Анализ верит атрибуту и не проверяет тело так строго. Нужно `return name is not null;`.
```

## Ограничения

**Атрибуты** — это обещания, и компилятор верит им на слово. Если метод обещает не-null и нарушает это, ошибка проявится позже. Данные извне (JSON, файл) анализ не проверяет, их проверяют явно.

```work
Предупреждения превращают в ошибки
Обещания nullable работают, только если их слушают. Поэтому в проекте включают `<WarningsAsErrors>nullable</WarningsAsErrors>`. А данные снаружи всё равно проверяют руками: JSON о твоих вопросительных знаках ничего не знает.
```

## Что запомнить

- Аннотации не проверяют значения во время работы.
- Атрибуты описывают договор твоего метода.
- `!` скрывает предупреждение, а не проблему.
