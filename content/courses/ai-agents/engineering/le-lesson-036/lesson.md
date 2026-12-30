# LangGraph

**LangGraph** это самый известный движок графов для агентов на Python. Ты уже написал его главную часть сам, поэтому новыми будут только имена. Примеры проверены на версии 1.3; здесь их читают, а запускают у себя: `pip install langgraph`.

## Архив Горизонта

Арсен собрал полку из подручных досок и гордился ею год. Потом купил готовую: у той были петли, замок и инструкция. «Зато теперь я понимаю, зачем нужны петли», — сказал он.

## Тот же граф другими словами

```python
import operator
from typing import Annotated, Literal, TypedDict

from langgraph.graph import END, START, StateGraph

class State(TypedDict):
    question: str
    notes: Annotated[list[str], operator.add]
    answer: str

def search(state: State):
    return {"notes": [f"найдено по «{state['question']}»"]}

def enough(state: State) -> Literal["search", "write"]:
    return "write" if len(state["notes"]) >= 2 else "search"

def write(state: State):
    return {"answer": f"Готово, заметок: {len(state['notes'])}"}

builder = StateGraph(State)
builder.add_node("search", search)
builder.add_node("write", write)
builder.add_edge(START, "search")
builder.add_conditional_edges("search", enough)
builder.add_edge("write", END)
graph = builder.compile()

print(graph.invoke({"question": "рейс", "notes": []})["answer"])
```

Программа напечатает `Готово, заметок: 2`. Правило слияния спрятано в типе: `Annotated[list[str], operator.add]`.

```pairs le-q-3601
Соедини свой движок и LangGraph.
словарь правил слияния = Annotated в описании состояния
стрелка с функцией = add_conditional_edges
предел шагов = recursion_limit
проверка схемы до запуска = compile
> Понимаешь слева, значит, прочитаешь и справа.
```

```bug le-q-3602
В ответ попадает только последняя заметка. Где ошибка?
---
class State(TypedDict):
    question: str
    notes: list[str] <-
    answer: str
> Без `Annotated[…, operator.add]` поле заменяется целиком. Ошибки не будет, просто данные тихо пропадут.
```

```quiz le-q-3603
Функция `enough` возвращает `Literal["search", "write"]`. Зачем этот тип?
- [x] По нему compile знает, куда ведут стрелки, и рисует схему
- [ ] Чтобы модель выбрала одно из слов
- [ ] Без него Python не запустит функцию
> Без подсказки фреймворк считает, что стрелка может вести в любой узел.
```

## Агент с инструментами

Цикл «модель, инструменты, модель» в графе занимает два узла. `MessagesState` это готовое состояние со списком сообщений, `ToolNode` выполняет просьбы, `tools_condition` проверяет, есть ли они.

```python
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

def think(state: MessagesState):
    return {"messages": [model.bind_tools(TOOLS).invoke(state["messages"])]}

builder = StateGraph(MessagesState)
builder.add_node("think", think)
builder.add_node("tools", ToolNode(TOOLS))
builder.add_edge(START, "think")
builder.add_conditional_edges("think", tools_condition)
builder.add_edge("tools", "think")
agent = builder.compile()
```

```diagram
Начало <data> | сообщение человека

think <step> | модель отвечает или просит

tools <step> | выполняет просьбы

Конец <data> | обычный ответ
---
Начало -> think
think -> tools: есть просьбы
think -> Конец: просьб нет
tools -> think
---
1. Начало > think: Модель видит весь список сообщений.
2. think > tools: tools_condition увидел просьбы.
3. tools > think: Результаты добавились в messages, модель думает снова.
4. think > Конец: Просьб больше нет, работа закончена.
> Это тот же цикл, что ты писал руками, только нарисованный.
```

```order le-q-3604
Расставь путь одного вопроса с одним инструментом.
1. think: модель просит find_flight
2. tools: функция вернула 10:00
3. think: модель видит результат и пишет ответ
4. конец
> Модель вызвали дважды: один раз, чтобы попросить, второй, чтобы ответить.
```

## Память о шагах

`compile(checkpointer=…)` включает сохранение после каждого узла: то, что ты делал в прошлом уроке про состояние. Имя работы передают в настройках.

```python
from langgraph.checkpoint.memory import InMemorySaver

graph = builder.compile(checkpointer=InMemorySaver())
config = {"configurable": {"thread_id": "работа-7"}}
graph.invoke({"question": "рейс", "notes": []}, config)

for snapshot in graph.get_state_history(config):
    print(snapshot.next, len(snapshot.values.get("notes", [])))
```

```text
() 2
('write',) 2
('search',) 1
('search',) 0
('__start__',) 0
```

История идёт от конца к началу: после каждого узла свой снимок. `InMemorySaver` годится для проб, на сервере берут `PostgresSaver` из отдельного пакета `langgraph-checkpoint-postgres`.

```quiz le-q-3605
Что будет, если вызвать граф ещё раз с тем же `thread_id`?
- [ ] Ошибка: работа уже есть
- [x] Он продолжит прежнее состояние: старые заметки останутся
- [ ] Начнёт с чистого листа
> Для нового разговора нужен новый `thread_id`. Перепутанный идентификатор показывает человеку чужой разговор, поэтому его проверяют по владельцу.
```

## Смотреть по ходу

`stream` отдаёт события по мере работы. Режим `updates` присылает изменения каждого узла, режим `messages` кусочки текста модели.

```python
for chunk in graph.stream({"question": "рейс", "notes": []}, config, stream_mode="updates"):
    print(chunk)
```

```text
{'search': {'notes': ['найдено по «рейс»']}}
{'search': {'notes': ['найдено по «рейс»']}}
{'write': {'answer': 'Готово, заметок: 2'}}
```

```fill le-q-3606
Человеку показывают текст по мере написания. Нужен режим…
---
for chunk in graph.stream(inputs, config, stream_mode=[["messages"|"values"|"updates"]]):
    show(chunk)
> `updates` пришлёт готовые части узлов, а `values` состояние целиком.
```

## Когда что-то ломается

Сеть моргнула в узле: повтор задают прямо при добавлении. Граф зациклился: сработает предел, по умолчанию его задают сами для каждого запуска.

```python
from langgraph.errors import GraphRecursionError
from langgraph.types import RetryPolicy

builder.add_node("search", search, retry_policy=RetryPolicy(max_attempts=3))

try:
    graph.invoke(inputs, {**config, "recursion_limit": 25})
except GraphRecursionError:
    summary = finish_without_tools(graph.get_state(config).values)
```

Состояние сохранено даже после такой остановки, поэтому можно подвести итог, а не показывать ошибку.

```predict le-q-3607
Сколько раз выполнится узел, который ошибся дважды, при трёх попытках?
---
attempts, failures = 0, 2
while attempts < 3:
    attempts += 1
    if attempts > failures:
        break
print(attempts)
= 3
> Третья попытка удалась. Значит, действие внутри узла обязано выдерживать повтор: ключ из прошлых уроков никуда не делся.
```

## Проверить без модели

Узлы это функции, их проверяют напрямую. А для пути подставляют поддельную модель, которая отвечает по списку.

```python run
class ScriptedModel:
    """Отвечает заранее написанными ответами по очереди."""

    def __init__(self, answers):
        self.answers = iter(answers)
        self.seen = []

    def invoke(self, messages):
        self.seen.append(len(messages))
        return next(self.answers)

model = ScriptedModel(["просьба: find_flight", "Вылет в 10:00"])
messages = ["Когда рейс?"]
messages += [model.invoke(messages), "результат: 10:00"]
messages.append(model.invoke(messages))
print(messages[-1], model.seen)
```

```text output
Вылет в 10:00 [1, 3]
```

Проверяем не то, «умная ли модель», а то, что граф прошёл нужные узлы и показал модели всё, что должен.

```work
Нужен ли фреймворк
Для двух инструментов и короткой работы хватит своего цикла: меньше зависимостей и всё видно. LangGraph окупается, когда нужны сохранение шагов, ожидание человека, возврат назад и схема, которую понимают все. В вакансиях его называют чаще прочих, поэтому знать стоит. Но на собеседовании спрашивают не имена функций, а «что происходит, если сервер упал между двумя узлами?». Ты уже знаешь ответ, потому что писал это сам.
```

## Что запомнить

- `StateGraph` это узлы, стрелки и состояние с правилами слияния в типах.
- `checkpointer` и `thread_id` дают продолжение, историю и ожидание человека.
- Фреймворк не отменяет ключей повтора и пределов.
