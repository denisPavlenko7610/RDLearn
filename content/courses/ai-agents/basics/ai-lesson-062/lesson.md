# LangGraph

Опишем агента как граф состояний: что делать дальше, решает переход.

## Архив Горизонта

Агент чинил тест по кругу: правка, запуск, та же ошибка. За ночь набралось триста кругов.

## Узлы и переходы

```python run
def fix(state):
    return {**state, "attempts": state["attempts"] + 1}

def route(state):
    return "end" if state["attempts"] >= state["needed"] else "fix"

state = {"attempts": 0, "needed": 3}
node = "fix"
while node != "end":
    state = fix(state)
    node = route(state)
print(state["attempts"])
```

```text output
3
```

Граф состоит из узлов, которые меняют состояние, и переходов между ними. Условный переход выбирает следующий узел по состоянию.

## Тот же граф в LangGraph

LangGraph — библиотека для таких графов. Пакет ставят отдельно, в браузере пример не запускается:

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    attempts: int

def fix(state: State):
    return {"attempts": state["attempts"] + 1}

def route(state: State):
    return "fix" if state["attempts"] < 3 else END

builder = StateGraph(State)
builder.add_node("fix", fix)
builder.add_edge(START, "fix")
builder.add_conditional_edges("fix", route)
graph = builder.compile()
print(graph.invoke({"attempts": 0}, config={"recursion_limit": 10}))
```

`START` и `END` отмечают вход и выход. Граф нужно скомпилировать перед запуском. `recursion_limit` ограничивает число шагов: превышение кончается ошибкой, а не бесконечной работой.

```quiz ai-q-244
Зачем графу с циклом ограничение числа шагов?
- [x] Чтобы ошибка не крутила его бесконечно
- [ ] Чтобы узлы выполнялись быстрее
- [ ] Чтобы убрать состояние
> Лимит срабатывает, даже если условие выхода неверно.
```

```fill ai-q-245
Выход из графа.
---
return "fix" if state["attempts"] < 3 else [[END|START|None]]
> END завершает выполнение.
```

## Найди ошибку

```python run
attempts, needed, steps = 0, 3, 0
while attempts != needed and steps < 10:
    steps += 1
    attempts += 2
print(attempts, steps)
```

```text output
20 10
```

Условие выхода проверяет точное равенство, и счётчик его перепрыгнул. Сравнивай через `>=`; лимит спас только от вечного цикла.

```work
Граф рисуют до кода
Схема на доске за пятнадцать минут показывает, где нет выхода из круга. У каждого возврата назад есть счётчик, у каждой ошибки дорога к человеку. Если граф вышел прямой линией, он не нужен: хватит трёх вызовов подряд.
```

## Что запомнить

- Узлы меняют состояние, переходы выбирают путь.
- Условный переход зависит от состояния.
- У цикла всегда есть лимит.
