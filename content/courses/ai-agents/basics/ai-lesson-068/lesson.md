# Интеграция с Unreal

Вызовем модель из игры на Unreal так, чтобы она не замирала и умела отменять запрос.

## Архив Горизонта

Пока персонаж «думал», весь симулятор стоял. Игрок решал, что игра зависла, и выключал её.

## Асинхронный адаптер

Запрос уходит, игра продолжается, а ответ приходит позже в обработчик. В Unreal для этого есть модуль HTTP:

```cpp
void UAiClient::Ask(const FString& Body)
{
    Request = FHttpModule::Get().CreateRequest();
    Request->SetURL(TEXT("https://example.test/chat"));
    Request->SetVerb(TEXT("POST"));
    Request->SetHeader(TEXT("Content-Type"), TEXT("application/json"));
    Request->SetContentAsString(Body);
    Request->OnProcessRequestComplete().BindUObject(this, &UAiClient::OnResponse);
    Request->ProcessRequest();
}

void UAiClient::Cancel()
{
    if (Request.IsValid())
    {
        Request->CancelRequest();
    }
}
```

`BindUObject` не вызовет обработчик уничтоженного объекта. В `OnResponse` сначала проверяют успех и код ответа, потом разбирают JSON. Модуль `HTTP` добавляют в `Build.cs`.

```quiz ai-q-256
Почему запрос к модели делают асинхронным?
- [x] Игровой поток не должен ждать ответа
- [ ] Синхронные запросы запрещены в C++
- [ ] Так ответ модели становится точнее
> Иначе кадр замирает до ответа.
```

## Отменённый ответ не применяют

```python run
class Dialog:
    def __init__(self):
        self.current = 0
        self.text = ""

    def ask(self):
        self.current += 1
        return self.current

    def on_reply(self, request_id, text):
        if request_id != self.current:
            return "пропущен"
        self.text = text
        return "показан"

dialog = Dialog()
first = dialog.ask()
second = dialog.ask()
print(dialog.on_reply(first, "старое"), dialog.on_reply(second, "новое"), dialog.text)
```

```text output
пропущен показан новое
```

Ответ на старый вопрос может прийти после нового. Номер запроса позволяет его отбросить. Для проверки разбора берут сохранённый образец ответа — fixture.

```order ai-q-257
Расставь жизнь запроса.
1. отправить запрос и запомнить его номер
2. продолжать игру
3. получить ответ и сверить номер
4. разобрать и показать
> Устаревший ответ не должен доходить до экрана.
```

## Найди ошибку

```python run
latest, text = 2, ""
for request_id, reply in [(2, "новое"), (1, "старое")]:
    text = reply
print(text)
```

```text output
старое
```

Опоздавший ответ затёр новый. Принимай только ответ с номером `latest`.

```work
Секунда тишины это много
Персонаж поднимает бровь, чешет затылок, говорит «хм»: пока играет анимация, приходит ответ. Не пришёл за две секунды, звучит заготовка. А если игрок ушёл, ответ выбрасывают, иначе персонаж заговорит с пустой комнатой.
```

## Что запомнить

- Запросы из игры асинхронные.
- Отмена и номер запроса защищают от старых ответов.
- Разбор проверяют на сохранённом образце.
