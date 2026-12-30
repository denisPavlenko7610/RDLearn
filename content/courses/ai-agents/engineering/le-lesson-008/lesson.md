# Много запросов сразу

Разобрать тысячу отзывов по одному: два секунды на каждый, полчаса ожидания. Модель при этом почти не занята нами: мы просто ждём ответа. Ждать можно **параллельно**. Но лимиты провайдера не дадут отправить всё разом, и за этим надо следить самим.

## Архив Горизонта

Лада открыла все двадцать касс сразу. Кассиров пришло восемь, и двенадцать очередей стояли к пустым окнам. На следующий день она открыла восемь касс и сделала одну очередь на всех.

## Одно ожидание вместо десяти

Пока ответ идёт по сети, Python свободен. `asyncio` переключается на другие запросы.

```python run
import asyncio
import time

async def model(text):
    await asyncio.sleep(0.05)
    return text.upper()

async def main():
    start = time.perf_counter()
    for text in ["а", "б", "в", "г"]:
        await model(text)
    one_by_one = time.perf_counter() - start

    start = time.perf_counter()
    answers = await asyncio.gather(*(model(text) for text in ["а", "б", "в", "г"]))
    together = time.perf_counter() - start
    print(answers, "быстрее втрое:", one_by_one > together * 3)

asyncio.run(main())
```

```text output
['А', 'Б', 'В', 'Г'] быстрее втрое: True
```

`gather` возвращает ответы **в порядке вопросов**, даже если последний пришёл первым. Это удобно: не надо искать, где чей.

```quiz le-q-801
Четыре запроса по секунде ушли параллельно. Сколько ждём?
- [x] Около секунды
- [ ] Четыре секунды
- [ ] Четверть секунды
> Каждый ответ всё равно идёт секунду. Просто ждём их одновременно.
```

## Не больше восьми сразу

**Семафор** это стойка с жетонами. Взял жетон: работаешь. Жетоны кончились: ждёшь, пока кто-то вернёт.

```python run
import asyncio

busy = 0
most = 0

async def model(text):
    global busy, most
    busy += 1
    most = max(most, busy)
    await asyncio.sleep(0.01)
    busy -= 1
    return len(text)

async def main():
    limit = asyncio.Semaphore(3)

    async def one(text):
        async with limit:
            return await model(text)

    answers = await asyncio.gather(*(one("слово" * n) for n in range(1, 11)))
    print(answers)
    print("одновременно не больше", most)

asyncio.run(main())
```

```text output
[5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
одновременно не больше 3
```

Число жетонов подбирают по лимиту провайдера, а не по мощности компьютера. Обычно начинают с десятка и увеличивают, пока не появятся ответы 429.

```fill le-q-802
Пропускай не больше пяти запросов сразу.
---
limit = asyncio.[[Semaphore|Queue|Event]](5)

async def one(text):
    async with limit:
        return await model(text)
> `async with` вернёт жетон и тогда, когда внутри случилась ошибка.
```

## Лимит бывает не один

Провайдер считает и запросы в минуту, и **токены в минуту**. Сто коротких вопросов пройдут, а десять длинных документов упрутся. Для токенов держат ведро: оно наполняется с постоянной скоростью, а запрос вычерпывает своё.

```python run
class Bucket:
    def __init__(self, size, per_second):
        self.size, self.speed = size, per_second
        self.level, self.at = size, 0

    def wait_for(self, tokens, now):
        self.level = min(self.size, self.level + (now - self.at) * self.speed)
        self.at = now
        self.level -= tokens
        return max(0, -self.level / self.speed)

bucket = Bucket(size=1_000, per_second=100)
for now, tokens in [(0, 600), (0, 600), (0, 300), (10, 100)]:
    print(f"в {now} с, {tokens} токенов: ждать {bucket.wait_for(tokens, now):.0f} с")
```

```text output
в 0 с, 600 токенов: ждать 0 с
в 0 с, 600 токенов: ждать 2 с
в 0 с, 300 токенов: ждать 5 с
в 10 с, 100 токенов: ждать 0 с
```

Ведро позволяет короткий всплеск: пока полное, запросы идут без паузы. Потом скорость ровная. Именно так устроены лимиты у большинства сервисов.

```predict le-q-803
Ведро на 100, скорость 10 в секунду, взяли 130. Сколько ждать?
---
level = 100 - 130
print(max(0, -level / 10))
= 3.0
> Не хватило тридцати. Три секунды, и ведро их нальёт.
```

## Один упал, остальные живы

По умолчанию `gather` при первой ошибке бросает её, и ответы остальных теряются. Для разбора пачки это не годится: из-за одного битого письма пропадут девяносто девять.

```python run
import asyncio

async def model(text):
    await asyncio.sleep(0)
    if not text:
        raise ValueError("пустое письмо")
    return text.title()

async def main():
    letters = ["жалоба", "", "вопрос"]
    results = await asyncio.gather(*(model(t) for t in letters), return_exceptions=True)
    for letter, result in zip(letters, results):
        if isinstance(result, Exception):
            print(f"{letter!r}: отложили, {result}")
        else:
            print(f"{letter!r}: {result}")

asyncio.run(main())
```

```text output
'жалоба': Жалоба
'': отложили, пустое письмо
'вопрос': Вопрос
```

А если части нужны только все вместе, берут **`TaskGroup`**: при первой ошибке он отменяет остальных и не тратит деньги зря.

```pairs le-q-804
Соедини задачу и инструмент.
Тысяча отдельных писем = gather с return_exceptions
Три куска одного ответа = TaskGroup
Не больше восьми сразу = Semaphore
> Вопрос один: что делать с остальными, если один упал?
```

```bug le-q-805
Отмена не работает: программа ловит её и продолжает. Где ошибка?
---
async def one(text):
    try:
        return await model(text)
    except BaseException: <-
        return None
> Отмена приходит как `CancelledError`, а это `BaseException`. Лови `Exception` или свои ошибки, и отмена пройдёт насквозь.
```

## Показывать по мере готовности

Человеку приятнее видеть ход работы. `as_completed` отдаёт результаты в том порядке, в каком они готовы.

```python run
import asyncio

async def model(name, seconds):
    await asyncio.sleep(seconds)
    return name

async def main():
    jobs = [model("длинное", 0.06), model("короткое", 0.01), model("среднее", 0.03)]
    done = 0
    for next_one in asyncio.as_completed(jobs):
        name = await next_one
        done += 1
        print(f"{done} из {len(jobs)}: {name}")

asyncio.run(main())
```

```text output
1 из 3: короткое
2 из 3: среднее
3 из 3: длинное
```

```quiz le-q-806
Чем `as_completed` отличается от `gather`?
- [ ] Он быстрее считает
- [x] Отдаёт ответы по мере готовности, а не в порядке вопросов
- [ ] Не требует `await`
> Общее время такое же. Разница в том, когда ты увидишь первый.
```

## Ночная пачка

Если ответ нужен не сейчас, а к утру, у провайдеров есть **пакетный режим** (Batch API). Файл с тысячами запросов отдают целиком, результат забирают в течение суток. Обычно это вдвое дешевле и не ест обычные лимиты.

```python run
import json

letters = ["Где порт?", "Верните деньги", "Спасибо!"]
lines = [json.dumps({"custom_id": f"letter-{n}", "text": text}, ensure_ascii=False) for n, text in enumerate(letters)]
print("\n".join(lines))

# Утром ответы пришли в другом порядке
answers = [{"custom_id": "letter-2", "kind": "похвала"}, {"custom_id": "letter-0", "kind": "вопрос"}]
by_id = {answer["custom_id"]: answer["kind"] for answer in answers}
for n, text in enumerate(letters):
    print(text, "->", by_id.get(f"letter-{n}", "повторить"))
```

```text output
{"custom_id": "letter-0", "text": "Где порт?"}
{"custom_id": "letter-1", "text": "Верните деньги"}
{"custom_id": "letter-2", "text": "Спасибо!"}
Где порт? -> вопрос
Верните деньги -> повторить
Спасибо! -> похвала
```

Порядок ответов не обещан, и какие-то строки могут не прийти. Поэтому у каждой есть свой номер, а пропавшие собирают в следующую пачку.

```quiz le-q-807
Что из этого стоит отдать ночной пачке?
- [x] Разметить сто тысяч старых писем
- [ ] Ответить жителю в чате
- [ ] Проверить заказ перед оплатой
> Пачка это про «к утру». Живой человек столько не ждёт.
```

```work
Продолжить с места падения
Разбор ста тысяч писем падает на семьдесят тысячном: кончилась память, перезагрузили сервер. Поэтому каждый готовый ответ сразу пишут в базу с номером письма. Новый запуск спрашивает базу, что уже сделано, и продолжает. Без этого вторая попытка стоит столько же, сколько первая.
```

## Что запомнить

- Ждать ответов можно параллельно, но жетонов ограниченное число.
- Лимит считают и в запросах, и в токенах.
- Для отдельных задач ошибки собирают, для частей одного ответа отменяют всё.
