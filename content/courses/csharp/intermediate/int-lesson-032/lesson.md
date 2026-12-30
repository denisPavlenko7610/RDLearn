# Фильтры исключений: catch и when

Один тип исключения часто означает разные ситуации. Фильтр `when` решает, ловить или пропустить дальше.

## Архив Горизонта

Связь с портом рвётся на секунду, и программа повторяет запрос. Но она так же упорно повторяет и запрос с неверным паролем, пока порт не блокирует станцию.

## Условие перед входом

```csharp run
foreach (int code in new[] { 503, 401 })
{
    try
    {
        throw new LinkException(code);
    }
    catch (LinkException error) when (error.Code >= 500)
    {
        Console.WriteLine($"{error.Code}: try again");
    }
    catch (LinkException error)
    {
        Console.WriteLine($"{error.Code}: ask a person");
    }
}

class LinkException : Exception
{
    public int Code { get; }
    public LinkException(int code) : base($"code {code}") => Code = code;
}
```

```text output
503: try again
401: ask a person
```

Если условие ложно, блок пропускается, как будто его нет, и поиск идёт дальше. Поймать и потом передумать через `throw;` тоже можно, но фильтр понятнее.

```quiz csi-q-063
Блок `catch (Exception)` поставили первым, а `catch (FormatException)` — вторым. Что произойдёт?
- [ ] Сработает более точный
- [x] Код не соберётся: до второго блока очередь не дойдёт
- [ ] Выполнятся оба
> Общий блок перехватывает всё. С фильтром `when` такой порядок допустим: фильтр может и отказаться.
```

## Повторить, но не бесконечно

```csharp run
int attempt = 0;
while (true)
{
    attempt++;
    try
    {
        Connect(attempt);
        Console.WriteLine($"connected on {attempt}");
        break;
    }
    catch (TimeoutException) when (attempt < 3)
    {
        Console.WriteLine($"attempt {attempt} failed");
    }
}

static void Connect(int attempt)
{
    if (attempt < 3) throw new TimeoutException();
}
```

```text output
attempt 1 failed
attempt 2 failed
connected on 3
```

Пока попытки есть, исключение поймано и цикл продолжается. На последней фильтр отвечает «нет», и ошибка уходит наверх.

```predict csi-q-064
Что выведет программа?
---
try
{
    throw new ArgumentException("x");
}
catch (Exception error) when (error is FormatException or ArgumentException)
{
    Console.WriteLine("input");
}
catch (Exception)
{
    Console.WriteLine("other");
}
= input
> Один фильтр объединил два типа.
```

```work
Повторять можно не всё
Обрыв сети повторяют: через секунду, через две, через четыре. «Неверный пароль» повторять бессмысленно, а «оплатить» опасно без ключа операции. В .NET для этого есть готовая библиотека устойчивости на основе Polly, и свой цикл обычно уже не пишут.
```

## Что запомнить

- `when` проверяется до входа в блок.
- Частные блоки ставят выше общих.
- Повторяют только временные ошибки и ограниченное число раз.
