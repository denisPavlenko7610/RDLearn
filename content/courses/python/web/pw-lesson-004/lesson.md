# Отказать вежливо

Число в начале ответа читают раньше, чем текст. По нему программа понимает, радоваться ей или нет. Удачный код пишут в декораторе, а ошибку **бросают**.

## Архив Горизонта

Вера построила склад, где на всё отвечали «200, хорошо». Нет товара, хорошо. Пожар, хорошо. Проверяющий ушёл довольный и немного обгоревший.

## Бросить ошибку

```fastapi run
from fastapi import FastAPI, HTTPException

app = FastAPI()
boxes = {1: "лампы", 2: "чайники"}


@app.get("/boxes/{box_id}")
def read(box_id: int):
    if box_id not in boxes:
        raise HTTPException(404, "Такой коробки нет")
    return {"id": box_id, "внутри": boxes[box_id]}


@app.get("/fire")
def fire():
    return 1 / 0
---
GET /boxes/2

GET /boxes/9

GET /fire
```

```text output
GET /boxes/2
200 OK
{"id":2,"внутри":"чайники"}

GET /boxes/9
404 Not Found
{"detail":"Такой коробки нет"}

GET /fire
500 Internal Server Error
Internal Server Error
ERROR: ZeroDivisionError: division by zero (main.py, строка 16)
```

- **`HTTPException`** прерывает функцию и сама собирает ответ. Текст кладётся в поле `detail`.
- Обычное исключение Python тоже не роняет сервер. Клиент увидит `500` без подробностей, а подробности останутся в журнале.

```bug pw-q-041
Коробки нет, а клиент всё равно получает 200 и странный ответ. Почему?
---
if box_id not in boxes:
    return HTTPException(404, "Такой коробки нет") <-
return boxes[box_id]
> Исключение надо **бросить**: `raise`. С `return` оно просто превращается в JSON с кодом 200.
```

## Код удачи

```fastapi run
from fastapi import FastAPI, HTTPException, status

app = FastAPI()
boxes = {1: "лампы"}


@app.post("/boxes/{box_id}", status_code=status.HTTP_201_CREATED)
def add(box_id: int, title: str):
    if box_id in boxes:
        raise HTTPException(status.HTTP_409_CONFLICT, "Место занято")
    boxes[box_id] = title
    return {"id": box_id}


@app.delete("/boxes/{box_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove(box_id: int):
    boxes.pop(box_id, None)
---
POST /boxes/2?title=чай

POST /boxes/2?title=суп

DELETE /boxes/2
```

```text output
POST /boxes/2?title=чай
201 Created
{"id":2}

POST /boxes/2?title=суп
409 Conflict
{"detail":"Место занято"}

DELETE /boxes/2
204 No Content
```

Имена из `status` это те же числа. Их берут, чтобы не держать в голове, что значит `409`.

```pairs pw-q-042
Какой код подходит
201 = создали новую запись
204 = сделали, рассказывать нечего
404 = такой записи нет
409 = спорит с тем, что уже есть
422 = данные не прошли проверку
> Коды 4xx: ошибся клиент. Коды 5xx: ошибся сервер.
```

```quiz pw-q-043
Клиент просит удалить коробку, которой уже нет. Что лучше ответить?
- [x] `204` или `404`, но одинаково во всём API
- [ ] `500`
- [ ] `200` и текст «ошибка»
> Коробки нет, цель достигнута, поэтому многие отвечают `204`. Важнее, чтобы правило было одно.
```

```compare fastapi
raise HTTPException(404, "Такой коробки нет")
=== aspnet
return TypedResults.NotFound();
> Ошибку возвращают как обычный результат. Для необычных случаев есть `Problem(...)`.
=== express
return res.status(404).json({ detail: 'Такой коробки нет' });
> Код ставят вручную. Забыл `return`, и функция побежит дальше.
=== django
raise Http404("Такой коробки нет")
> Исключение есть, но ответ по умолчанию это страница, не JSON.
=== spring
throw new ResponseStatusException(NOT_FOUND, "Такой коробки нет");
> Приём тот же: бросить исключение с кодом.
```

```work
Подробности внутрь, вежливость наружу
В ответе `500` нельзя показывать текст исключения: там бывают пути, запросы к базе и даже пароли. Клиенту дают номер запроса, а полный текст пишут в журнал под тем же номером. Поддержка спросит номер и найдёт всё за минуту.
```

## Что запомнить

- Ошибку бросают через `raise HTTPException(код, текст)`.
- Код удачи пишут в декораторе: `status_code=201`.
- Необработанное исключение это `500`, причина остаётся в журнале.
