# Таблица как класс

До сих пор данные жили в словаре и умирали вместе с сервером. Теперь их хранит база, а разговаривает с ней **SQLAlchemy**: таблица становится классом, строка объектом.

## Архив Горизонта

Архив города держали в памяти одного робота. Каждую ночь робота выключали экономить свет. Каждое утро город знакомился заново. Иона принесла ему блокнот.

## Описать и записать

```fastapi run
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Citizen(Base):
    __tablename__ = "citizens"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    floor: Mapped[int | None]


engine = create_engine("sqlite:///city.db")
Base.metadata.create_all(engine)

with Session(engine) as session:
    session.add(Citizen(name="Мира", floor=7))
    session.add(Citizen(name="Рен"))
    session.commit()

with Session(engine) as session:
    for citizen in session.scalars(select(Citizen).order_by(Citizen.name)):
        print(citizen.id, citizen.name, citizen.floor)
```

```text output
1 Мира 7
2 Рен None
```

- **`Mapped[str]`** это обязательная колонка, `Mapped[int | None]` может быть пустой.
- **`engine`** знает, где база. Он один на всё приложение.
- **`Session`** это рабочий стол: на него кладут объекты, а **`commit()`** записывает всё разом.

```pairs pw-q-131
Кто за что отвечает
engine = держит соединения с базой
Session = копит изменения одного дела
commit() = записывает накопленное
select(Citizen) = описывает запрос, но ещё не выполняет
> Движок живёт всё время, сессия несколько миллисекунд.
```

```quiz pw-q-132
Сделали `session.add(...)`, а `commit()` забыли. Что окажется в базе?
- [x] Ничего
- [ ] Запись без номера
- [ ] Запись, но видна только через минуту
> Выход из `with` без `commit` отменяет всё, что было на столе.
```

## Вместе с FastAPI

Сессию выдаёт зависимость с `yield`: одна сессия на один запрос.

```fastapi run
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Citizen(Base):
    __tablename__ = "citizens"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]


class CitizenCreate(BaseModel):
    name: str


class CitizenPublic(CitizenCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int


engine = create_engine("sqlite:///city.db")
Base.metadata.create_all(engine)


def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]
app = FastAPI()


@app.post("/citizens", response_model=CitizenPublic, status_code=201)
def create(data: CitizenCreate, session: SessionDep) -> Citizen:
    citizen = Citizen(**data.model_dump())
    session.add(citizen)
    session.commit()
    return citizen


@app.get("/citizens/{citizen_id}", response_model=CitizenPublic)
def read(citizen_id: int, session: SessionDep) -> Citizen:
    citizen = session.get(Citizen, citizen_id)
    if citizen is None:
        raise HTTPException(404, "Такого жителя нет")
    return citizen


@app.get("/citizens", response_model=list[CitizenPublic])
def read_all(session: SessionDep):
    return session.scalars(select(Citizen)).all()
---
POST /citizens
{"name": "Кай"}

GET /citizens/1

GET /citizens/5

GET /citizens
```

```text output
POST /citizens
201 Created
{"name":"Кай","id":1}

GET /citizens/1
200 OK
{"name":"Кай","id":1}

GET /citizens/5
404 Not Found
{"detail":"Такого жителя нет"}

GET /citizens
200 OK
[{"name":"Кай","id":1}]
```

- **`session.get`** ищет по главному ключу, `select` по любым условиям.
- `from_attributes=True` разрешает модели Pydantic читать поля объекта, а не словаря.
- Номер придумала база. После `commit()` он уже есть в объекте.

```bug pw-q-133
Под нагрузкой сервер путает данные разных людей. Какая строка виновата?
---
engine = create_engine("sqlite:///city.db")
session = Session(engine) <-

@app.get("/citizens")
def read_all():
    return session.scalars(select(Citizen)).all()
> Одна сессия на всех это один рабочий стол на весь город. Каждому запросу нужна своя.
```

```compare fastapi
class Citizen(Base):
    __tablename__ = "citizens"
    id: Mapped[int] = mapped_column(primary_key=True)
=== aspnet
class CityDb : DbContext { public DbSet<Citizen> Citizens => Set<Citizen>(); }
> Entity Framework: контекст играет роль сессии, `SaveChangesAsync()` вместо `commit`.
=== express
model Citizen { id Int @id @default(autoincrement()) name String }
> В Prisma таблицы описывают в отдельном файле, а код клиента создаёт команда.
=== django
class Citizen(models.Model):
    name = models.CharField(max_length=50)
> ORM встроена. Сессии нет: каждый `save()` сразу пишет в базу.
=== spring
@Entity class Citizen { @Id @GeneratedValue Long id; String name; }
> JPA и репозиторий: `interface CitizenRepository extends JpaRepository<Citizen, Long>`.
```

```work
SQLModel или SQLAlchemy
Автор FastAPI сделал **SQLModel**: один класс сразу и таблица, и модель Pydantic. Внутри та же SQLAlchemy. Для маленьких проектов удобно. В больших чаще держат их раздельно, потому что таблица и ответ со временем расходятся. Базой на сервере обычно стоит PostgreSQL, меняется только строка в `create_engine`.
```

## Что запомнить

- Класс от `Base` это таблица, объект это строка.
- `Session` на запрос, `engine` на приложение.
- Без `commit()` ничего не сохранилось.
