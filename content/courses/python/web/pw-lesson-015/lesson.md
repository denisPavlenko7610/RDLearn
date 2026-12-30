# Страницы, поиск и «всё или ничего»

Список растёт, и отдавать его целиком уже нельзя. А ещё есть дела из двух шагов, где половина хуже, чем ничего.

## Архив Горизонта

Зоя переводила винтик со склада на склад. Со старого списала, а до нового позвонить не успела: кончился обед. Винтик три дня числился нигде. Он прислал открытку.

## Поиск, порядок, страница

```fastapi run
from collections.abc import Iterator
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Query
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Part(Base):
    __tablename__ = "parts"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    price: Mapped[int]


engine = create_engine("sqlite:///parts.db")
Base.metadata.create_all(engine)
with Session(engine) as session:
    names = ["винт", "винтик", "гайка", "болт", "винтище"]
    session.add_all([Part(name=name, price=len(name) * 10) for name in names])
    session.commit()


def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session


class Filters(BaseModel):
    q: str = ""
    sort: Literal["name", "price"] = "name"
    limit: int = Field(2, ge=1, le=100)
    offset: int = Field(0, ge=0)


app = FastAPI()


@app.get("/parts")
def read(filters: Annotated[Filters, Query()], session: Annotated[Session, Depends(get_session)]):
    query = select(Part).where(Part.name.contains(filters.q))
    total = session.scalar(select(func.count()).select_from(query.subquery()))
    column = {"name": Part.name, "price": Part.price}[filters.sort]
    page = query.order_by(column, Part.id).limit(filters.limit).offset(filters.offset)
    return {"total": total, "items": [part.name for part in session.scalars(page)]}
---
GET /parts?q=винт

GET /parts?q=винт&offset=2

GET /parts?sort=price&limit=1
```

```text output
GET /parts?q=винт
200 OK
{"total":3,"items":["винт","винтик"]}

GET /parts?q=винт&offset=2
200 OK
{"total":3,"items":["винтище"]}

GET /parts?sort=price&limit=1
200 OK
{"total":5,"items":["винт"]}
```

- Параметры хвоста собраны в модель **`Filters`**: `Annotated[Filters, Query()]`.
- Запрос строится по кусочкам и уходит в базу один раз.
- **`order_by`** обязателен: без порядка база вправе вернуть строки как захочет, и на второй странице повторится первая.

```bug pw-q-151
Пользователь может прислать кусок SQL и увидеть чужие данные. Какая строка опасна?
---
query = select(Part).order_by(Part.name)
query = query.where(text(f"name = '{q}'")) <-
query = query.limit(20)
> Текст клиента вклеили прямо в запрос. Пиши `Part.name == q`: значение уйдёт отдельно и командой не станет.
```

```quiz pw-q-152
Почему `sort` это `Literal`, а не просто строка?
- [x] Чтобы нельзя было сортировать по любой колонке
- [ ] Так быстрее
- [ ] Строки нельзя передать в `order_by`
> Клиент выбирает из списка, а не пишет имя колонки. По порядку строк можно узнать и то, что не показывают.
```

## Всё или ничего

**Транзакция** это несколько изменений, которые случатся вместе или не случатся вовсе. `session.begin()` сам сделает `commit` в конце или **`rollback`** при ошибке.

```fastapi run
from sqlalchemy import CheckConstraint, create_engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Store(Base):
    __tablename__ = "stores"
    __table_args__ = (CheckConstraint("screws >= 0", name="screws_not_negative"),)

    name: Mapped[str] = mapped_column(primary_key=True)
    screws: Mapped[int]


engine = create_engine("sqlite:///stores.db")
Base.metadata.create_all(engine)
with Session(engine) as session, session.begin():
    session.add_all([Store(name="старый", screws=5), Store(name="новый", screws=0)])


def move(count: int) -> None:
    with Session(engine) as session, session.begin():
        session.get_one(Store, "новый").screws += count
        session.flush()
        session.get_one(Store, "старый").screws -= count


def show() -> None:
    with Session(engine) as session:
        print({store.name: store.screws for store in session.scalars(select(Store))})


move(3)
show()
try:
    move(4)
except IntegrityError as error:
    print("база не разрешила:", error.orig)
show()
```

```text output
{'старый': 2, 'новый': 3}
база не разрешила: CHECK constraint failed: screws_not_negative
{'старый': 2, 'новый': 3}
```

Во второй раз новый склад уже получил винтики, но старый ушёл в минус, и база отменила **оба** изменения. `flush()` отправляет накопленное в базу, но ещё не сохраняет навсегда.

```order pw-q-153
Что происходит при неудачном переводе?
1. Транзакция началась
2. Новому складу прибавили
3. Старый ушёл в минус, база возразила
4. `rollback` вернул оба склада как было
> Половина перевода не увидит никто, даже соседний запрос.
```

```compare fastapi
with session.begin(): ...
=== aspnet
await using var transaction = await db.Database.BeginTransactionAsync();
> Один `SaveChangesAsync()` уже транзакция. Отдельная нужна, когда сохранений несколько.
=== express
await prisma.$transaction(async tx => { … });
> Внутри работают только через `tx`, иначе запрос пойдёт мимо транзакции.
=== django
with transaction.atomic(): ...
> Удобная обёртка. Ещё можно включить `ATOMIC_REQUESTS` на каждый запрос.
=== spring
@Transactional void move(int count) { … }
> Аннотация на методе. Откат по умолчанию только для непроверяемых исключений.
```

```work
Когда страниц тысячи
`OFFSET 100000` заставляет базу прочитать и выбросить сто тысяч строк. На больших списках берут **курсор**: «дай двадцать после записи с номером 731». Это `where(Part.id > last_id)`. Работает одинаково быстро и не пропускает строки, если кто-то добавил новую.
```

## Что запомнить

- Списку нужны предел, порядок и общее число.
- Значения клиента передают в условия, а не вклеивают в SQL.
- Связанные изменения живут в одной транзакции.
