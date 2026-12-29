# Обещания

Запрос к серверу занимает время. Результата ещё нет, но есть объект, который говорит: «будет или не будет, я сообщу». Это `Promise`, обещание.

## Архив Горизонта

Кай отдаёт пальто в гардероб и получает номерок. «Пальто у меня нет, но есть номерок. С ним можно идти пить чай».

## Три состояния

```javascript run
function loadTrain(number) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (number > 0) resolve(`Поезд ${number} на линии`);
            else reject(new Error("Такого поезда нет"));
        }, 10);
    });
}

const answer = loadTrain(7);
answer.then(text => console.log(text));
console.log("Запрос ушёл");

await answer;
```

```text output
Запрос ушёл
Поезд 7 на линии
```

- **ожидает**: ответа пока нет;
- **выполнено**: вызвали `resolve`, значение придёт в `then`;
- **отклонено**: вызвали `reject`, ошибка придёт в `catch`.

Состояние меняется один раз и навсегда. Последняя строка с `await` просит программу дождаться ответа, про неё следующий урок.

## Цепочка

```javascript run
await Promise.resolve(20)
    .then(celsius => celsius * 9 / 5)
    .then(value => value + 32)
    .then(fahrenheit => console.log(`${fahrenheit}°F`));
```

```text output
68°F
```

`then` возвращает новое обещание с тем, что вернула функция. Поэтому шаги идут друг за другом, а не вкладываются.

```bug
Дальше по цепочке приходит `undefined`. Какая строка потеряла ответ?
---
loadUser(1)
    .then(user => {
        loadOrders(user); <-
    })
    .then(orders => console.log(orders));
> С фигурными скобками нужен `return`. Иначе следующий шаг не знает, чего ждать.
```

## Отказ

```javascript run
await Promise.reject(new Error("Связи нет"))
    .then(() => console.log("сюда не попадём"))
    .catch(error => console.log(`Беда: ${error.message}`))
    .finally(() => console.log("Лампочка погасла"));
```

```text output
Беда: Связи нет
Лампочка погасла
```

Ошибка пролетает мимо всех `then` до ближайшего `catch`. `finally` сработает в любом случае: там убирают индикатор загрузки.

```predict js-q-341
Что появится?
---
await Promise.resolve("а")
    .then(value => { throw new Error(value + "б"); })
    .catch(error => error.message + "в")
    .then(value => console.log(value));
= абв
> `catch` вернул обычное значение, и цепочка снова в порядке.
```

```quiz js-q-342
Что плохого в цепочке без `catch`?
- [x] Ошибка останется незамеченной или уронит программу
- [ ] `then` не сработает
- [ ] Обещание выполнится дважды
> В браузере появится красная строка в консоли, а человек увидит вечную загрузку. Node.js просто остановится.
```

```work
Обещания редко создают руками
`new Promise` нужен, чтобы обернуть старое: таймер или обратный вызов. А `fetch`, чтение файлов и базы данных уже возвращают обещания. Если видишь `new Promise` вокруг `fetch`, это лишний слой, и ошибки в нём обычно теряются.
```

```compare javascript
loadTrain(7)
    .then(text => console.log(text))
    .catch(error => console.log(error.message));
=== typescript
loadTrain(7)
    .then((text: string) => console.log(text))
    .catch((error: Error) => console.log(error.message));
> Тип ответа нигде не записан, его приходится помнить.
=== python
task = asyncio.create_task(load_train(7))
> Обещание начинает работать сразу. Корутина в Python ждёт, пока её не запустят.
=== java
loadTrain(7).thenAccept(System.out::println)
    .exceptionally(e -> { System.out.println(e.getMessage()); return null; });
> `CompletableFuture` это `Promise`, `thenApply` это `then`, `exceptionally` это `catch`.
=== csharp
Task<string> answer = LoadTrainAsync(7);
> `Task` это `Promise`. Ответ нельзя забрать сразу через `Result`: ждать, остановив поток, здесь нечем.
=== cpp
std::future<std::string> answer = std::async(loadTrain, 7);
> `future` ждут через `get()`, останавливая поток. Здесь к ответу прикрепляют функцию.
=== c
load_train(7, on_ready, on_error);
> Вместо двух функций в аргументах приходит объект, к которому их прикрепляют потом.
=== php
$promise->then(fn($text) => print($text), fn($e) => print($e->getMessage()));
> Библиотека не нужна, обещания встроены в язык.
=== go
result := make(chan string, 1)
go func() { result <- loadTrain(7) }()
> Канала нет: ответ и ошибка приходят через один объект, и только один раз.
=== kotlin
val answer: Deferred<String> = async { loadTrain(7) }
> `Deferred` это `Promise`, а область для корутины не нужна.
=== swift
let task = Task { try await loadTrain(7) }
> `Task` это `Promise`, ответ получают через `then` или `await`.
=== rust
let answer = tokio::spawn(load_train(7));
> Обещание начинает работать сразу. `Future` в Rust ждёт, пока его не опросят.
```

## Что запомнить

- Обещание ожидает, выполнено или отклонено, и это меняется один раз.
- `then` возвращает новое обещание, поэтому шаги идут цепочкой.
- В конце нужен `catch`, а уборка в `finally`.
