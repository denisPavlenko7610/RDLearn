# Тесты вместо надежды

Проверять сервер руками весело один раз. На сотый раз это делают тесты: отправили запрос, сравнили ответ, и так за секунду для всего сервера.

## Архив Горизонта

Лада проверяла мосты прыжками. Мост держит Ладу, значит держит город. Когда по мосту поехал трамвай, Лада поняла, что тестировала не то. Мост тоже понял.

## Первый тест

**`TestClient`** шлёт запросы приложению без сети, а **pytest** находит функции `test_…` и запускает их.

```fastapi run
# main.py
from fastapi import FastAPI, HTTPException

app = FastAPI()
bridges = {1: "Старый"}


@app.get("/bridges/{number}")
def read(number: int):
    if number not in bridges:
        raise HTTPException(404, "Моста нет")
    return {"name": bridges[number]}


# test_main.py
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_reads_bridge():
    answer = client.get("/bridges/1")
    assert answer.status_code == 200
    assert answer.json() == {"name": "Старый"}


def test_unknown_bridge():
    assert client.get("/bridges/9").status_code == 404
```

```text output
..                                                                       [100%]
2 passed
```

- Обычный **`assert`**: не равно, и тест упал.
- Точка в выводе это прошедший тест.
- Проверяют и счастливый путь, и отказ: ошибки в отказах замечают последними.

Посмотри, как pytest рассказывает о провале.

```fastapi run
def load(trams: int) -> int:
    return trams * 40


def test_two_trams():
    assert load(2) == 90
```

```text output
F                                                                        [100%]
=================================== FAILURES ===================================
________________________________ test_two_trams ________________________________

    def test_two_trams():
>       assert load(2) == 90
E       assert 80 == 90
E        +  where 80 = load(2)

main.py:6: AssertionError
=========================== short test summary info ============================
FAILED main.py::test_two_trams - assert 80 == 90
1 failed
```

Он показал и строку, и оба значения. Поэтому в тестах пишут простые сравнения.

```quiz pw-q-221
Тест проверяет: «в ответе есть слово name». Чего он не заметит?
- [x] Что имя пустое или чужое
- [ ] Что сервер упал
- [ ] Что адрес не найден
> Слабая проверка почти всегда зелёная. Сравнивай ответ целиком.
```

## Подготовка: fixture

Каждому тесту нужна чистая база. Её готовит **фикстура**: функция, чьё имя тест просто пишет в аргументах.

```fastapi run
# main.py
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, FastAPI
from sqlalchemy import func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Bridge(Base):
    __tablename__ = "bridges"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]


def get_session() -> Iterator[Session]:
    raise RuntimeError("тест полез в рабочую базу")
    yield


SessionDep = Annotated[Session, Depends(get_session)]
app = FastAPI()


@app.post("/bridges/{name}", status_code=201)
def build(name: str, session: SessionDep):
    session.add(Bridge(name=name))
    session.commit()
    return {"total": session.scalar(select(func.count(Bridge.id)))}


# test_main.py
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import Base, app, get_session


@pytest.fixture
def client():
    engine = create_engine("sqlite://", poolclass=StaticPool)
    Base.metadata.create_all(engine)

    def test_session():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = test_session
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_first_bridge(client):
    assert client.post("/bridges/Новый").json() == {"total": 1}


def test_starts_empty(client):
    assert client.post("/bridges/Другой").json() == {"total": 1}
```

```text output
..                                                                       [100%]
2 passed
```

- **`dependency_overrides`** подменил сессию: рабочей базы тест даже не видел.
- Вторая проверка тоже получила `1`: база у каждого теста своя, поэтому порядок не важен.

```order pw-q-222
Что делает pytest с фикстурой?
1. Видит имя `client` в аргументах теста
2. Выполняет фикстуру до `yield`
3. Запускает тест
4. Выполняет уборку после `yield`
> Знакомая форма? Так же работают зависимости FastAPI.
```

## Много случаев одной строкой

```fastapi run
import pytest


def fare(age: int) -> int:
    if age < 7:
        return 0
    return 20 if age < 18 else 40


@pytest.mark.parametrize(("age", "price"), [(6, 0), (7, 20), (17, 20), (18, 40)])
def test_fare(age, price):
    assert fare(age) == price
```

```text output
....                                                                     [100%]
4 passed
```

Проверили **границы**: 6 и 7, 17 и 18. Ошибки с `<` и `<=` живут именно там.

```bug pw-q-223
Тесты зелёные по одному, а вместе падают. Какая строка их связала?
---
client = TestClient(app)
orders = [] <-

def test_adds():
    orders.append(1)
    assert len(orders) == 1

def test_empty():
    assert orders == []
> Общий список помнит прошлый тест. Состояние создают заново, лучше всего фикстурой.
```

```compare fastapi
client = TestClient(app)
assert client.get("/bridges/1").status_code == 200
=== aspnet
var client = new WebApplicationFactory<Program>().CreateClient();
> Фабрика поднимает всё приложение в памяти, службы подменяют в `ConfigureServices`.
=== express
await request(app).get('/bridges/1').expect(200);
> Библиотека Supertest вместе с Vitest или встроенным `node:test`.
=== django
self.client.get("/bridges/1")
> Каждый тест `TestCase` идёт в транзакции, которую потом откатывают.
=== spring
mockMvc.perform(get("/bridges/1")).andExpect(status().isOk());
> MockMvc проверяет без сети. Для базы запускают Testcontainers.
```

```work
Какая база у тестов
SQLite в памяти быстрая, но это не PostgreSQL: другие типы, другие ошибки. Поэтому в серьёзных проектах тесты поднимают настоящий PostgreSQL в контейнере через **Testcontainers**, а каждый тест откатывают транзакцией. CI запускает всё это на каждую правку, и красный тест не пускает её в главную ветку.
```

## Что запомнить

- `TestClient` проверяет сервер без сети, `assert` сравнивает.
- Фикстура готовит чистое состояние, `dependency_overrides` подменяет базу.
- Проверяй отказы и границы, а не только удачу.
