# LangChain

Сначала соберём цепочку руками, потом узнаем её во фреймворке.

## Архив Горизонта

Марк подключил фреймворк в первый же день и не мог сказать, какой запрос уходит модели.

## Цепочка без фреймворка

```python run
def prompt(data):
    return f"Кратко объясни: {data['topic']}"

def fake_model(text):
    return {"text": f"Ответ на «{text}»  "}

def parse(reply):
    return reply["text"].strip()

def chain(data):
    return parse(fake_model(prompt(data)))

print(chain({"topic": "шлюз"}))
```

```text output
Ответ на «Кратко объясни: шлюз»
```

Цепочка — шаги, где выход одного идёт на вход следующего: шаблон, модель, разбор ответа. Подставная модель (fake model) отвечает предсказуемо, поэтому цепочку проверяют без сети и денег.

## То же во фреймворке

LangChain — библиотека с готовыми частями для таких цепочек. Шаги соединяют знаком `|`. Пример требует установленного пакета `langchain-core`, в браузере он не запускается:

```python
from langchain_core.language_models.fake_chat_models import FakeListChatModel
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

prompt = ChatPromptTemplate.from_template("Кратко объясни: {topic}")
model = FakeListChatModel(responses=["Это дверь с двумя створками."])
chain = prompt | model | StrOutputParser()
print(chain.invoke({"topic": "шлюз"}))
```

Интерфейсы библиотеки меняются между версиями, поэтому версию пакета фиксируют и сверяются с её документацией.

```order ai-q-242
Расставь шаги цепочки.
1. подставить данные в шаблон
2. вызвать модель
3. разобрать ответ
4. проверить результат
> Каждый шаг можно тестировать отдельно.
```

## Что значит знак |

```python run
class Step:
    def __init__(self, run):
        self.run = run

    def __or__(self, other):
        return Step(lambda value: other.run(self.run(value)))

double = Step(lambda x: x * 2)
show = Step(lambda x: f"итого {x}")
print((double | show).run(4))
```

```text output
итого 8
```

`a | b` создаёт новый шаг: сначала `a`, потом `b`. Фреймворк даёт готовые шаги, повторы и трассировку, но ту же работу можно написать обычными функциями. Если цепочка из трёх шагов, функций часто достаточно.

```quiz ai-q-243
Зачем в тестах подставная модель?
- [x] Ответ предсказуем и не стоит денег
- [ ] Она умнее настоящей
- [ ] Без неё Python не запустится
> Тестируют свой код, а не настроение модели.
```

## Найди ошибку

```python run crash
def parse(reply):
    return reply["text"].strip()

def fake_model(text):
    return "готово"

print(parse(fake_model("привет")))
```

Подставная модель вернула строку, а разбор ждёт словарь. Fake model должна отвечать в той же форме, что и настоящая.

```work
Сначала без каркаса
Первую версию пишут прямым вызовом: сто строк, всё видно. Каркас берут, когда понятно, какую боль он снимет: десять подключений, повторы, журнал шагов. Меняются они быстро, поэтому статью двухлетней давности лучше закрыть.
```

## Что запомнить

- Цепочка — это последовательность функций.
- Фреймворк не отменяет понимания шагов.
- Подставная модель повторяет форму настоящей.
