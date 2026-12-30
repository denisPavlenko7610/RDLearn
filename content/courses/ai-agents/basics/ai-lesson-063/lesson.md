# Согласие человека на действие

Поставим паузу перед действием и продолжим с того же места после ответа.

## Архив Горизонта

Помощник отправил заявку на закупку, а потом спросил, отправлять ли её.

## Пауза и продолжение

```python run
def run(state):
    if state["step"] == "plan":
        state.update(step="approve", action="заказать 2 насоса")
    if state["step"] == "approve":
        if "answer" not in state:
            return "жду решения: " + state["action"]
        state["step"] = "act" if state["answer"] == "да" else "stop"
    return "выполнено" if state["step"] == "act" else "отменено"

state = {"step": "plan"}
print(run(state))
state["answer"] = "да"
print(run(state))
```

```text output
жду решения: заказать 2 насоса
выполнено
```

Перед действием с последствиями состояние сохраняют (checkpoint), а человеку показывают, что именно будет сделано. После ответа работа продолжается с сохранённого места. Нет ответа — нет действия.

```quiz ai-q-246
Что показать человеку перед подтверждением?
- [x] Само действие и его параметры
- [ ] Только слово «продолжить?»
- [ ] Весь журнал модели
> Согласие имеет смысл, если понятно, на что.
```

## В LangGraph

Для паузы есть `interrupt`, для продолжения `Command(resume=...)`, а состояние хранит checkpointer. Пример для своего компьютера:

```python
from typing import TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import StateGraph, START, END
from langgraph.types import Command, interrupt

class State(TypedDict):
    approved: bool

def approve(state: State):
    answer = interrupt("Заказать 2 насоса?")
    return {"approved": answer == "да"}

builder = StateGraph(State)
builder.add_node("approve", approve)
builder.add_edge(START, "approve")
builder.add_edge("approve", END)
graph = builder.compile(checkpointer=InMemorySaver())

config = {"configurable": {"thread_id": "order-7"}}
graph.invoke({"approved": False}, config)
print(graph.invoke(Command(resume="да"), config))
```

При продолжении узел выполняется заново с начала, поэтому действия до `interrupt` не должны повторно что-то менять. `thread_id` указывает, какой именно запуск продолжить.

```order ai-q-247
Расставь подтверждаемое действие.
1. подготовить действие
2. сохранить состояние и показать его человеку
3. получить ответ
4. выполнить только при согласии
> Действие всегда после ответа.
```

## Найди ошибку

```python run
answer = None
if answer != "нет":
    print("отправлено")
```

```text output
отправлено
```

Молчание принято за согласие. Действуй только при явном `answer == "да"`.

```work
Ответ придёт завтра
Человек ушёл домой, а работа ждёт. Держать программу включённой нельзя: состояние сохраняют и продолжают, когда ответят. К утру мир мог измениться, поэтому перед самим действием проверяют ещё раз: цена та же? место есть?
```

## Что запомнить

- Пауза стоит до действия.
- Продолжают с сохранённого состояния.
- Только явное согласие разрешает действие.
