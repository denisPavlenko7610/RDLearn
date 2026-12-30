# Анкета, которая проверяет себя

Когда данных много, их кладут в **тело** запроса. Как оно должно выглядеть, описывает **модель**: класс от `BaseModel` из библиотеки **Pydantic**.

## Архив Горизонта

Даша завела анкету для роботов. Поле «сколько колёс» робот-пылесос заполнил словом «да». Анкету приняли. Теперь в отчёте у города «да» колёс, и это на четыре больше, чем в прошлом году.

## Класс вместо проверок

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Robot(BaseModel):
    name: str
    wheels: int
    color: str = "серый"


@app.post("/robots")
def add(robot: Robot):
    return {"приняли": robot.name, "колёс": robot.wheels, "цвет": robot.color}
---
POST /robots
{"name": "Пых", "wheels": 4}

POST /robots
{"name": "Шур", "wheels": "да"}

POST /robots
{"name": "Бум"}
```

```text output
POST /robots
200 OK
{"приняли":"Пых","колёс":4,"цвет":"серый"}

POST /robots
422 Unprocessable Entity
{"detail":[{"type":"int_parsing","loc":["body","wheels"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"да"}]}

POST /robots
422 Unprocessable Entity
{"detail":[{"type":"missing","loc":["body","wheels"],"msg":"Field required","input":{"name":"Бум"}}]}
```

- Аргумент с типом модели FastAPI берёт **из тела**.
- Внутри функции уже готовый объект: `robot.wheels` точно число.
- В ответе `422` поле **`loc`** показывает место ошибки: `["body", "wheels"]`.

```quiz pw-q-031
Поле `color: str = "серый"` в JSON не прислали. Что получит функция?
- [ ] Ошибку 422
- [ ] `None`
- [x] `"серый"`
> Поле со значением по умолчанию необязательное. Без него поле обязано прийти.
```

## Необязательное поле

Модель живёт и без сервера. Так удобно проверять свои правила.

```fastapi run
from pydantic import BaseModel, ValidationError


class Robot(BaseModel):
    name: str
    owner: str | None = None
    tags: list[str] = []


robot = Robot(name="Пых", tags=["шумный"])
print(robot)
print(robot.model_dump())
print(robot.model_dump_json(exclude_none=True))

try:
    Robot(name="Шур", tags="тихий")
except ValidationError as error:
    print(error.errors()[0]["msg"])
```

```text output
name='Пых' owner=None tags=['шумный']
{'name': 'Пых', 'owner': None, 'tags': ['шумный']}
{"name":"Пых","tags":["шумный"]}
Input should be a valid list
```

- **`str | None = None`**: поле можно не присылать.
- **`model_dump()`** делает словарь, `model_dump_json()` сразу строку JSON.

```bug pw-q-032
Поле `owner` хотели сделать необязательным, но без него приходит 422. Где ошибка?
---
class Robot(BaseModel):
    name: str
    owner: str | None <-
> Тип разрешает `None`, но прислать поле всё равно нужно. Необязательным его делает только `= None`.
```

## Всё вместе

Путь, хвост и тело спокойно живут в одной функции. FastAPI разложит сам.

```fastapi run
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Note(BaseModel):
    text: str


@app.put("/robots/{robot_id}/note")
def leave_note(robot_id: int, note: Note, loud: bool = False):
    text = note.text.upper() if loud else note.text
    return {"робот": robot_id, "записка": text}
---
PUT /robots/3/note?loud=true
{"text": "почини колесо"}
```

```text output
PUT /robots/3/note?loud=true
200 OK
{"робот":3,"записка":"ПОЧИНИ КОЛЕСО"}
```

```order pw-q-033
Что происходит с телом запроса?
1. Приходит текст JSON
2. Pydantic сверяет поля и типы
3. Создаётся объект модели
4. Вызывается твоя функция
> Если второй шаг не прошёл, остальных не будет, а клиент получит 422.
```

```compare fastapi
class Robot(BaseModel):
    name: str
    wheels: int
=== aspnet
record Robot(string Name, int Wheels);
> Форму описывает запись. Проверки добавляют аннотациями и `AddValidation()`.
=== express
const robot = robotSchema.parse(req.body);
> Сам Express ничего не проверяет. Обычно берут библиотеку Zod.
=== django
class RobotForm(forms.Form):
    name = forms.CharField()
    wheels = forms.IntegerField()
> Для JSON чаще ставят Django REST framework, там похожие классы зовут serializers.
=== spring
record Robot(@NotBlank String name, @NotNull Integer wheels) {}
> Перед параметром пишут `@Valid @RequestBody`, иначе проверок не будет.
```

```work
Модель это договор
Мобильная команда смотрит не в твой код, а в описание модели. Переименовал поле, и у них сломалось приложение. Поэтому поля в живом API не переименовывают, а добавляют рядом новое, и старое держат, пока все не переедут. Отдельные модели для «создать» и «показать» тоже норма: наружу не должно утечь лишнее.
```

## Что запомнить

- Тело запроса описывают классом от `BaseModel`.
- Обязательность решает значение по умолчанию, а не `None` в типе.
- В функцию попадает уже проверенный объект.
