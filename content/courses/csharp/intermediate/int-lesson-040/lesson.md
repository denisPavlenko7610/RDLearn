# Ошибки в асинхронном коде

Исключение внутри async-метода не вылетает сразу. Оно сохраняется в `Task` и ждёт, пока результат заберут.

## Архив Горизонта

Копия архива не сохранилась, но никто не узнал: программа бодро написала «готово». Ошибка была, просто её никто не спросил.

## Ошибка появляется на await

```csharp run
using System.Threading.Tasks;

Task task = SaveAsync("");
Console.WriteLine($"faulted: {task.IsFaulted}");

try
{
    await task;
}
catch (ArgumentException error)
{
    Console.WriteLine($"caught: {error.Message}");
}

static async Task SaveAsync(string name)
{
    await Task.CompletedTask;
    if (name == "") throw new ArgumentException("empty name");
}
```

```text output
faulted: True
caught: empty name
```

При вызове ничего не случилось: исключение лежало в задаче. Убери `await`, и программа закончится, ничего не сказав.

```quiz csi-q-079
Почему `try { SaveAsync(""); } catch { … }` без `await` ничего не поймает?
- [x] Ошибка осталась в задаче, а `try` уже закончился
- [ ] Async-методы не бросают исключений
- [ ] `catch` без типа здесь не работает
> Ловить нужно там, где стоит `await`.
```

## Несколько ошибок сразу

```csharp run
using System.Threading.Tasks;

Task all = Task.WhenAll(FailAsync("north"), FailAsync("south"), Task.CompletedTask);
try
{
    await all;
}
catch (InvalidOperationException error)
{
    Console.WriteLine($"first: {error.Message}");
    foreach (Exception inner in all.Exception.InnerExceptions) Console.WriteLine($"- {inner.Message}");
}

static async Task FailAsync(string name)
{
    await Task.CompletedTask;
    throw new InvalidOperationException(name);
}
```

```text output
first: north
- north
- south
```

`await` отдаёт только первое исключение. Все лежат в свойстве `Exception` у общей задачи, поэтому её сохраняют в переменную.

## Пусть остальные доработают

Когда одна неудача не должна испортить весь отчёт, ошибку ловят внутри каждой работы.

```csharp run
using System.Linq;
using System.Threading.Tasks;

string[] lines = await Task.WhenAll(new[] { 4, 0, 2 }.Select(SafeAsync));
Console.WriteLine(string.Join(" | ", lines));

static async Task<string> SafeAsync(int parts)
{
    try
    {
        return $"{await ShareAsync(parts)}";
    }
    catch (DivideByZeroException)
    {
        return "failed";
    }
}

static async Task<int> ShareAsync(int parts) => await Task.FromResult(100) / parts;
```

```text output
25 | failed | 50
```

```predict csi-q-080
Что выведет программа?
---
using System.Threading.Tasks;
try
{
    await WorkAsync();
    Console.WriteLine("A");
}
catch (InvalidOperationException)
{
    Console.WriteLine("B");
}
finally
{
    Console.WriteLine("C");
}
static async Task WorkAsync()
{
    await Task.CompletedTask;
    throw new InvalidOperationException();
}
= B
= C
> С `await` блоки `try`, `catch` и `finally` работают как в обычном коде.
```

```work
Задача, о которой забыли
Запустил и не дождался: ошибка внутри исчезла без следа. Письма не уходят неделю, в журнале чисто. Если ждать правда не нужно, работу отдают очереди или фоновому сервису, а внутри обязательно ловят и записывают ошибку.
```

## Что запомнить

- Ошибка хранится в `Task` и появляется на `await`.
- `WhenAll` показывает первую, все лежат в `Exception.InnerExceptions`.
- Задача без `await` теряет ошибку молча.
