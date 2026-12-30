# Клиент AI на C#

Спрячем провайдера за интерфейсом и проверим клиент без настоящей сети.

## Архив Горизонта

Тесты игры ходили к настоящей модели: падали без интернета и тратили деньги при каждом запуске.

## Интерфейс провайдера

Игре нужен один метод: отдать текст и получить ответ. Всё остальное — дело конкретного провайдера:

```csharp
public interface IChatProvider
{
    Task<string> CompleteAsync(string prompt, CancellationToken cancellationToken);
}
```

`CancellationToken` позволяет отменить запрос, когда игрок закрыл окно. Та же мысль на Python:

```python run
class FakeProvider:
    def complete(self, prompt):
        return "Шлюз открыт."

def describe(provider, thing):
    return provider.complete(f"Опиши: {thing}")

print(describe(FakeProvider(), "шлюз"))
```

```text output
Шлюз открыт.
```

## Подмена HTTP

В .NET запросы `HttpClient` идут через `HttpMessageHandler`. Подставной обработчик отдаёт заранее заданный ответ, и клиент проверяется целиком, без сети:

```csharp
public sealed class FakeHandler(HttpStatusCode status, string body) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken) =>
        Task.FromResult(new HttpResponseMessage(status)
        {
            Content = new StringContent(body)
        });
}

var client = new HttpClient(new FakeHandler(HttpStatusCode.TooManyRequests, ""));
var response = await client.GetAsync("https://example.test/chat");
Console.WriteLine((int)response.StatusCode); // 429
```

Запись вида `class FakeHandler(...)` требует C# 12; в проекте на Unity пиши обычный конструктор. Проверяют не только успех: коды 429 и 500, пустое тело, отмену.

```quiz ai-q-252
Что даёт подставной HttpMessageHandler?
- [x] Клиент проверяется без сети с любым ответом
- [ ] Настоящая модель отвечает быстрее
- [ ] Ключ доступа больше не нужен в игре
> Подменяется только транспорт, код клиента остаётся настоящим.
```

Ключ доступа не кладут в сборку игры: его оттуда достанут. Игра ходит на свой сервер, а ключ остаётся на нём.

```pairs ai-q-253
Соедини случай и реакцию клиента.
код 200 = разобрать ответ
код 429 = подождать и повторить позже
код 500 = сообщить о сбое сервиса
отмена = прекратить без сообщения об ошибке
> Разные исходы требуют разных действий.
```

## Найди ошибку

```python run
status, body = 500, ""
print(f"Реплика: {body}")
```

```text output
Реплика: 
```

Код ответа не проверен, и пустое тело ушло в игру как реплика. Сначала статус, потом текст, и запасная фраза на сбой.

```work
Подделка днём, модель ночью
Обычные тесты берут записанный ответ: быстро и всегда одинаково. А раз в сутки отдельная проверка ходит к настоящей модели и сообщает, если та стала отвечать иначе. В .NET общий интерфейс для этого уже есть: `IChatClient`.
```

## Что запомнить

- Провайдер прячут за интерфейсом с отменой.
- Транспорт в тестах подменяют.
- Ключ не лежит в клиенте игры.
