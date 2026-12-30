# Один интерфейс для всех моделей

Модели меняются быстрее, чем времена года. Сегодня лучшая у одной компании, через месяц у другой, а через два старую отключают. Если имя провайдера рассыпано по всему коду, каждая смена превращается в ремонт. Поэтому между программой и моделью ставят **свой интерфейс**.

## Архив Горизонта

Рен сменил мотор на лодке за одиннадцать минут. Сосед менял такой же три дня: в его лодке мотор был приварен. «Крепление, — сказал Рен. — Всё дело в креплении».

## Что отличается у провайдеров

Один и тот же вопрос, две библиотеки. Это настоящий код, для запуска ему нужны ключи.

```python
from anthropic import Anthropic
from openai import OpenAI

RULES = "Отвечай коротко."
QUESTION = "Когда открыт порт?"

message = Anthropic().messages.create(
    model=MODEL_A,
    max_tokens=1000,
    system=RULES,
    messages=[{"role": "user", "content": QUESTION}],
)
text_a = "".join(part.text for part in message.content if part.type == "text")

response = OpenAI().responses.create(model=MODEL_B, instructions=RULES, input=QUESTION)
text_b = response.output_text
```

Правила называются `system` или `instructions`, сообщения лежат в `messages` или `input`, ответ приходит списком частей или готовой строкой. Смысл один: **правила, разговор, ответ и расход**. Его и вынесем в свой интерфейс.

```pairs le-q-201
Соедини смысл и имена у провайдеров.
Правила для модели = system или instructions
Что спросили = messages или input
Сколько это стоило = usage
> `MODEL_A` и `MODEL_B` здесь переменные: имя модели хранят в настройках, а не в коде.
```

## Своя форма ответа

Начнём с того, что нужно нашей программе. Не «ответ OpenAI», а просто ответ: текст, расход и причина остановки.

```python run
from dataclasses import dataclass

@dataclass(frozen=True)
class Reply:
    text: str
    input_tokens: int
    output_tokens: int
    stop: str = "end"

reply = Reply("Порт открыт с 6 до 22.", input_tokens=24, output_tokens=9)
print(reply.text)
print(reply.input_tokens + reply.output_tokens, reply.stop)
```

```text output
Порт открыт с 6 до 22.
33 end
```

**`stop`** говорит, почему модель замолчала: `end` значит закончила сама, `length` значит упёрлась в предел длины, `tool` значит просит вызвать инструмент. У провайдеров эти слова разные, а в нашей программе будут одни.

```quiz le-q-202
Ответ пришёл с причиной `length`. Что это значит?
- [ ] Ответ слишком короткий
- [x] Ответ оборван на полуслове: кончился предел длины
- [ ] Вопрос был слишком длинный
> Такой текст нельзя показывать как готовый. Увеличь предел или попроси отвечать короче.
```

## Протокол: договор без наследования

Теперь опишем, что умеет любая модель. Для этого есть **`Protocol`**: класс подходит, если у него есть нужный метод. Наследоваться не надо.

```python run
from dataclasses import dataclass
from typing import Protocol

@dataclass(frozen=True)
class Reply:
    text: str
    input_tokens: int
    output_tokens: int
    stop: str = "end"

class Llm(Protocol):
    def complete(self, rules: str, question: str) -> Reply: ...

class FakeLlm:
    """Отвечает заготовками: для уроков и тестов."""

    def __init__(self, answers):
        self.answers = list(answers)

    def complete(self, rules, question):
        text = self.answers.pop(0)
        return Reply(text, len(rules + question) // 4, len(text) // 4)

def ask_desk(llm: Llm, question: str) -> str:
    return llm.complete("Отвечай коротко.", question).text

llm = FakeLlm(["С 6 до 22.", "30 монет."])
print(ask_desk(llm, "Когда открыт порт?"))
print(ask_desk(llm, "Сколько стоит проезд?"))
```

```text output
С 6 до 22.
30 монет.
```

Функция `ask_desk` не знает, кто отвечает. Ей подойдёт заглушка, облачная модель или своя на соседнем сервере.

```quiz le-q-203
Почему `FakeLlm` подходит под `Llm`, хотя не наследуется от него?
- [x] У него есть метод `complete` с такими же параметрами
- [ ] Python не проверяет типы, поэтому подойдёт что угодно
- [ ] Потому что имя заканчивается на `Llm`
> Это утиная типизация с проверкой: редактор и mypy заметят, если метода нет.
```

```fill le-q-204
Опиши договор для модели, которая умеет считать токены.
---
class Counter([[Protocol|object|dataclass]]):
    def count(self, text: str) -> int: ...
> Три точки вместо тела: договор описывает, что есть, а не как сделано.
```

## Адаптер: переводчик для провайдера

**Адаптер** прячет чужую библиотеку и переводит её слова на наши. Вот он целиком, а библиотеку заменяет маленькая копия с такой же формой ответа.

```python run
from dataclasses import dataclass
from types import SimpleNamespace as Box

@dataclass(frozen=True)
class Reply:
    text: str
    input_tokens: int
    output_tokens: int
    stop: str = "end"

class Vendor:
    """Как будто библиотека провайдера: своя форма ответа."""

    def create(self, model, system, messages, max_tokens):
        parts = [Box(type="thinking", text="хм"), Box(type="text", text="С 6 до 22.")]
        return Box(content=parts, stop_reason="end_turn", usage=Box(input_tokens=21, output_tokens=8))

STOPS = {"end_turn": "end", "max_tokens": "length", "tool_use": "tool"}

class VendorLlm:
    def __init__(self, client, model):
        self.client, self.model = client, model

    def complete(self, rules, question):
        answer = self.client.create(
            model=self.model,
            system=rules,
            messages=[{"role": "user", "content": question}],
            max_tokens=1000,
        )
        text = "".join(part.text for part in answer.content if part.type == "text")
        usage = answer.usage
        return Reply(text, usage.input_tokens, usage.output_tokens, STOPS.get(answer.stop_reason, "other"))

print(VendorLlm(Vendor(), "small").complete("Коротко.", "Когда открыт порт?"))
```

```text output
Reply(text='С 6 до 22.', input_tokens=21, output_tokens=8, stop='end')
```

Адаптер делает три вещи: раскладывает наш запрос по их полям, собирает текст только из частей с типом `text`, переводит причину остановки. Незнакомая причина превращается в `other`, а не роняет программу: провайдер может добавить новую в любой день.

```bug le-q-205
Адаптер иногда показывает людям черновые мысли модели. Где ошибка?
---
def complete(self, rules, question):
    answer = self.client.create(system=rules, messages=make(question))
    text = "".join(part.text for part in answer.content) <-
    return Reply(text, answer.usage.input_tokens, answer.usage.output_tokens)
> Ответ состоит из частей разных типов: рассуждения, текст, вызов инструмента. Собирай только те, у которых `type == "text"`.
```

## Какую модель взять, решают настройки

Имя модели и провайдера хранят отдельно от кода. Тогда смена модели это правка настроек, а не выпуск новой версии.

```python run
class Port:
    def complete(self, question):
        return "порт: " + question

class Cloud:
    def complete(self, question):
        return "облако: " + question

MAKERS = {"port": Port, "cloud": Cloud}

def make_llm(settings):
    name = settings.get("LLM", "port")
    if name not in MAKERS:
        raise ValueError(f"неизвестная модель {name!r}, есть: {', '.join(MAKERS)}")
    return MAKERS[name]()

print(make_llm({"LLM": "cloud"}).complete("привет"))
print(make_llm({}).complete("привет"))
try:
    make_llm({"LLM": "clod"})
except ValueError as error:
    print(error)
```

```text output
облако: привет
порт: привет
неизвестная модель 'clod', есть: port, cloud
```

Опечатка в настройках должна остановить программу **при запуске** и сказать, какие имена есть. Хуже, когда о ней узнают из первого запроса жителя.

```quiz le-q-206
Когда лучше узнать об опечатке в имени модели?
- [x] При запуске сервиса
- [ ] При первом вопросе пользователя
- [ ] Из счёта в конце месяца
> Проверка настроек при запуске называется fail fast: чем раньше упало, тем дешевле.
```

## Зачем это в тестах

Представь тест, который ходит в настоящую модель. Он медленный, платный и сегодня зелёный, а завтра красный, хотя код не менялся. С заглушкой тест проверяет **наш код**: что мы отправили и что сделали с ответом.

```python run
class SpyLlm:
    def __init__(self, text):
        self.text, self.calls = text, []

    def complete(self, rules, question):
        self.calls.append((rules, question))
        return self.text

def ask_desk(llm, question):
    text = llm.complete("Отвечай коротко.", question.strip())
    return text or "Модель промолчала. Позову человека."

spy = SpyLlm("")
print(ask_desk(spy, "  Когда открыт порт? "))
assert spy.calls == [("Отвечай коротко.", "Когда открыт порт?")]
print("запросов:", len(spy.calls))
```

```text output
Модель промолчала. Позову человека.
запросов: 1
```

Пустой ответ настоящая модель даёт редко, и дождаться его в тесте невозможно. Заглушка вернёт его сразу, и окажется, что наш код к этому готов.

```predict le-q-207
Что напечатает программа?
---
class SpyLlm:
    def __init__(self):
        self.calls = 0

    def complete(self, question):
        self.calls += 1
        return "ответ"

spy = SpyLlm()
for question in ["порт", "", "театр"]:
    if question:
        spy.complete(question)
print(spy.calls)
= 2
> Пустой вопрос до модели не дошёл. Шпион считает только настоящие обращения.
```

```work
Готовая прослойка или своя?
Есть библиотеки с одним интерфейсом к сотне моделей, например LiteLLM. Они хороши, когда моделей много и нужен общий вход для всей компании. Для одного сервиса своя прослойка в пятьдесят строк понятнее: в ней только то, чем вы пользуетесь, и новое умение провайдера не надо ждать от чужой библиотеки. Главное, чтобы граница была одна.
```

## Что запомнить

- Программа зависит от своего интерфейса, а не от библиотеки провайдера.
- Адаптер переводит запрос, текст, расход и причину остановки.
- Заглушка с тем же методом делает тесты быстрыми и честными.
