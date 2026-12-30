# Починка ответа и запасные пути

Ответ не прошёл проверку. Выбросить и спросить заново? Можно лучше: показать модели, **что именно не так**. Чаще всего вторая попытка удачна. А на случай, если нет, нужен запасной путь, и он тоже часть программы.

## Архив Горизонта

Раньше Вера возвращала бланк со словом «Неверно». Люди исправляли что-то наугад. Теперь она подчёркивает строку и пишет рядом: «Число от 1 до 20, у вас 300». Со второго раза правильно у девяти из десяти.

## Ошибка, понятная модели

Сообщения Pydantic подробные, но длинные. Соберём короткий список: поле, что не так, что пришло.

```fastapi run
from pydantic import BaseModel, Field, ValidationError

class Booking(BaseModel):
    people: int = Field(ge=1, le=20)
    day: str

def explain(error):
    return [f"{'.'.join(map(str, e['loc']))}: {e['msg']}, пришло {e['input']!r}" for e in error.errors()]

try:
    Booking.model_validate_json('{"people": 300, "day": null}')
except ValidationError as error:
    print("\n".join(explain(error)))
```

```text output
people: Input should be less than or equal to 20, пришло 300
day: Input should be a valid string, пришло None
```

Поле `loc` это путь: у вложенных объектов он выглядит как `items.2.count`. Модель поймёт, какую именно строку чинить.

```quiz le-q-701
Что лучше отправить модели после неудачи?
- [ ] «Ответ неверный, попробуй ещё раз»
- [x] Список полей с причиной и пришедшим значением
- [ ] Весь стек вызовов Python
> Чем точнее замечание, тем меньше модель меняет то, что уже было верно.
```

## Петля починки

Модель получает свой прошлый ответ и список ошибок. Число попыток ограничено: если не вышло дважды, третья редко помогает.

```fastapi run
from pydantic import BaseModel, Field, ValidationError

class Booking(BaseModel):
    people: int = Field(ge=1, le=20)
    day: str

class FakeLlm:
    def __init__(self, answers):
        self.answers, self.seen = list(answers), []

    def complete(self, messages):
        self.seen.append(messages[-1]["content"])
        return self.answers.pop(0)

def ask(llm, letter, tries=2):
    messages = [{"role": "user", "content": letter}]
    for _ in range(tries):
        text = llm.complete(messages)
        try:
            return Booking.model_validate_json(text)
        except ValidationError as error:
            notes = "; ".join(f"{e['loc'][0]}: {e['msg']}" for e in error.errors())
            messages += [
                {"role": "assistant", "content": text},
                {"role": "user", "content": "Исправь только эти поля. " + notes},
            ]
    return None

llm = FakeLlm(['{"people": 0, "day": "пятница"}', '{"people": 2, "day": "пятница"}'])
print(ask(llm, "Приедем в пятницу вдвоём"))
print(llm.seen[1])
```

```text output
people=2 day='пятница'
Исправь только эти поля. people: Input should be greater than or equal to 1
```

Мы отправляем разговор целиком: вопрос, неверный ответ, замечания. Без прошлого ответа модель начнёт с нуля и может ошибиться уже в другом месте.

```order le-q-702
Расставь шаги починки.
1. проверить ответ по схеме
2. собрать список ошибок
3. добавить в разговор прошлый ответ и замечания
4. спросить ещё раз
5. после последней попытки включить запасной путь
> Число попыток известно заранее. Бесконечная починка это бесконечный счёт.
```

```bug le-q-703
Починка иногда идёт бесконечно. Где ошибка?
---
def ask(llm, messages):
    while True: <-
        text = llm.complete(messages)
        problems = check(text)
        if not problems:
            return text
        messages.append(note(problems))
> Нужен предел: `for _ in range(2)`. Модель может застрять на одной ошибке навсегда.
```

## Правила, которых нет в схеме

Схема знает, что рейс это строка. Что рейс **существует** и места есть, знает только наша программа. Эти проверки идут в ту же петлю.

```fastapi run
FLIGHTS = {"Г-7": 3, "Г-9": 40}

def problems(booking):
    found = []
    flight, people = booking["flight"], booking["people"]
    if flight not in FLIGHTS:
        found.append(f"рейса {flight} нет, есть: {', '.join(FLIGHTS)}")
    elif people > FLIGHTS[flight]:
        found.append(f"на {flight} мест {FLIGHTS[flight]}, просят {people}")
    return found

print(problems({"flight": "Г-8", "people": 2}))
print(problems({"flight": "Г-7", "people": 5}))
print(problems({"flight": "Г-9", "people": 5}))
```

```text output
['рейса Г-8 нет, есть: Г-7, Г-9']
['на Г-7 мест 3, просят 5']
[]
```

Первое замечание модель починит: в нём перечислены годные рейсы. Второе **чинить нельзя**. Если попросить «исправься», модель послушно запишет трёх человек вместо пяти. Эту ошибку показывают человеку.

```quiz le-q-704
На рейсе три места, а просят пять. Что делать?
- [ ] Попросить модель исправить ответ
- [x] Сказать человеку, что мест не хватает
- [ ] Записать три места
> Модель поняла письмо верно. Не сошёлся мир, а не ответ.
```

```pairs le-q-705
Соедини проблему и того, кто её решает.
Поле не того типа = модель, со списком ошибок
Мест не хватает = человек
Сервис мест не отвечает = повтор запроса
> Прежде чем чинить, спроси: кто ошибся? Модель, мир или сеть.
```

## Лестница запасных путей

Модель не справилась или недоступна. Человек всё равно должен что-то получить. Запасные пути выстраивают лестницей, от лучшего к простому.

```python
answer = main_model() or other_model() or saved_answer() or form() or human()
```

```fastapi run
def ladder(steps, question):
    for name, step in steps:
        try:
            answer = step(question)
        except Exception as error:
            print(f"  {name}: не вышло, {error}")
            continue
        if answer:
            return name, answer
    return "никто", "Попробуйте позже."

def main_model(question):
    raise TimeoutError("нет ответа 10 с")

def saved(question):
    return {"порт": "Порт открыт с 6 до 22."}.get(question)

def human(question):
    return "Передал вопрос дежурному. Ответит в течение часа."

steps = [("модель", main_model), ("сохранённый ответ", saved), ("человек", human)]
print(ladder(steps, "порт"))
print(ladder(steps, "театр"))
```

```text output
  модель: не вышло, нет ответа 10 с
('сохранённый ответ', 'Порт открыт с 6 до 22.')
  модель: не вышло, нет ответа 10 с
('человек', 'Передал вопрос дежурному. Ответит в течение часа.')
```

Последняя ступень не зависит ни от модели, ни от сети. И на каждой ступени пишут в журнал, какая сработала: если люди неделю получают сохранённые ответы, об этом надо узнать не от них.

```predict le-q-706
Кто ответит?
---
steps = [("модель", None), ("кэш", ""), ("форма", "Заполните бланк"), ("человек", "Жду")]
for name, answer in steps:
    if answer:
        print(name)
        break
= форма
> `None` и пустая строка не считаются ответом. Первая ступень с настоящим ответом побеждает.
```

```quiz le-q-707
Чем плох ответ «Что-то пошло не так»?
- [x] Человек не знает, что делать дальше
- [ ] Он слишком короткий
- [ ] Его нельзя перевести
> Хороший отказ говорит, что случилось и какой следующий шаг: подождать, заполнить форму, позвонить.
```

## Не выбрасывай половину

В письме десять товаров, девять разобрались, один нет. Вернуть ошибку на всё письмо обидно. Проверяй элементы по одному и сохрани годные.

```fastapi run
from pydantic import BaseModel, Field, ValidationError

class Item(BaseModel):
    name: str = Field(min_length=2)
    count: int = Field(ge=1)

def split(rows):
    good, bad = [], []
    for row in rows:
        try:
            good.append(Item.model_validate(row))
        except ValidationError as error:
            bad.append((row, error.errors()[0]["loc"][0]))
    return good, bad

rows = [{"name": "лампа", "count": 2}, {"name": "?", "count": 1}, {"name": "карта", "count": 0}]
good, bad = split(rows)
print([item.name for item in good])
for row, field in bad:
    print("проверить руками:", row, "поле", field)
```

```text output
['лампа']
проверить руками: {'name': '?', 'count': 1} поле name
проверить руками: {'name': 'карта', 'count': 0} поле count
```

Плохие строки идут человеку вместе с причиной. А если в деле важна целостность, например в переводе денег, половина недопустима: тогда всё или ничего.

```work
Считай, как часто чинят
Доля ответов, прошедших с первой попытки, это лучший градусник промпта. Было 97%, стало 80%: кто-то поменял схему, или провайдер обновил модель. Петля починки спрячет беду от людей, но счёт вырастет, а ответы станут медленнее. Поэтому число починок выводят на панель рядом с ошибками.
```

## Что запомнить

- Модели возвращают точный список ошибок и её прошлый ответ.
- Чинят ошибки формы, а расхождения с миром показывают человеку.
- Последняя ступень запасного пути не зависит от модели.
