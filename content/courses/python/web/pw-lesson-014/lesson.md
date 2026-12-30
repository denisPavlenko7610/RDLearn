# Связи и лишние сто запросов

У корабля есть экипаж, у заказа строки. В базе это **внешний ключ**, а в SQLAlchemy ещё и удобное поле: `ship.crew` вернёт список людей.

## Архив Горизонта

Рен носил чашки на двадцатый этаж по одной. Поднос стоял рядом. На подносе было написано «поднос». На сотой чашке Рен присел отдохнуть. На поднос.

## Две стороны связи

```fastapi run
from sqlalchemy import ForeignKey, create_engine, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Ship(Base):
    __tablename__ = "ships"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    crew: Mapped[list["Sailor"]] = relationship(back_populates="ship", cascade="all, delete-orphan")


class Sailor(Base):
    __tablename__ = "sailors"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    ship_id: Mapped[int] = mapped_column(ForeignKey("ships.id"))
    ship: Mapped[Ship] = relationship(back_populates="crew")


engine = create_engine("sqlite:///port.db")
Base.metadata.create_all(engine)

with Session(engine) as session:
    ship = Ship(name="Ласточка", crew=[Sailor(name="Мира"), Sailor(name="Кай")])
    session.add(ship)
    session.commit()

    print([sailor.name for sailor in ship.crew])
    print(ship.crew[1].ship.name)
    session.delete(ship)
    session.commit()
    print("матросов в базе:", session.scalar(select(func.count(Sailor.id))))
```

```text output
['Мира', 'Кай']
Ласточка
матросов в базе: 0
```

- **`ForeignKey`** это колонка в базе, `relationship` это удобство в Python.
- `back_populates` склеивает обе стороны.
- **`cascade`** решает судьбу матросов, когда корабль списали. Здесь они уходят вместе с ним.

```fill pw-q-141
Матрос хранит номер корабля.
---
ship_id: Mapped[int] = mapped_column([[ForeignKey("ships.id")|ForeignKey(Ship)|relationship("ships")]])
> В ключе пишут имя таблицы и колонки, а не имя класса.
```

## Беда по имени N+1

Посчитаем запросы к базе. Их видно, если попросить движок рассказывать о каждом.

```fastapi run
from sqlalchemy import ForeignKey, create_engine, event, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, selectinload


class Base(DeclarativeBase):
    pass


class Ship(Base):
    __tablename__ = "ships"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    crew: Mapped[list["Sailor"]] = relationship()


class Sailor(Base):
    __tablename__ = "sailors"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    ship_id: Mapped[int] = mapped_column(ForeignKey("ships.id"))


engine = create_engine("sqlite:///port.db")
Base.metadata.create_all(engine)
with Session(engine) as session:
    for number in range(1, 11):
        session.add(Ship(name=f"Корабль {number}", crew=[Sailor(name="Боцман")]))
    session.commit()

queries = 0


@event.listens_for(engine, "before_cursor_execute")
def count(*_):
    global queries
    queries += 1


for title, query in [
    ("по одному", select(Ship)),
    ("подносом", select(Ship).options(selectinload(Ship.crew))),
]:
    queries = 0
    with Session(engine) as session:
        people = sum(len(ship.crew) for ship in session.scalars(query))
    print(f"{title}: людей {people}, запросов {queries}")
```

```text output
по одному: людей 10, запросов 11
подносом: людей 10, запросов 2
```

Поле `ship.crew` **ленивое**: база спрашивается в тот миг, когда его тронули. Один запрос за кораблями и ещё десять за экипажами, отсюда имя **N+1**. `selectinload` забирает все экипажи одним вторым запросом.

```diagram
Маршрут <step> | хочет корабли с экипажем | код
Корабли <data> | 10 строк | таблица
Экипаж <data> | 10 строк | таблица
---
Маршрут -> Корабли
Маршрут -> Экипаж
---
1. Маршрут > Корабли: дай все корабли
2. Маршрут > Экипаж: дай людей для кораблей 1, 2, … 10
> Два похода вместо одиннадцати. На сотне кораблей разница станет заметна глазу.
```

```quiz pw-q-142
На двух кораблях всё летает, на тысяче страница думает три секунды. Что проверить первым?
- [x] Сколько запросов уходит на одну страницу
- [ ] Размер памяти сервера
- [ ] Версию Python
> N+1 прячется, пока данных мало. Поэтому счётчик запросов включают ещё при разработке.
```

```pairs pw-q-143
Чем загрузить связанное
selectinload = список: второй запрос за всеми сразу
joinedload = один объект: приклеить через JOIN
raiseload = запретить, пусть упадёт в тесте
> `raiseload("*")` превращает тихий N+1 в громкую ошибку.
```

```compare fastapi
select(Ship).options(selectinload(Ship.crew))
=== aspnet
db.Ships.Include(ship => ship.Crew)
> Без `Include` список просто останется пустым: лени по умолчанию нет.
=== express
prisma.ship.findMany({ include: { crew: true } })
> Prisma сама собирает второй запрос.
=== django
Ship.objects.prefetch_related("crew")
> Для одного объекта есть `select_related`, он делает JOIN.
=== spring
@EntityGraph(attributePaths = "crew") List<Ship> findAll();
> Или запрос с `join fetch`. N+1 тут такой же частый гость.
```

```work
Как ловят N+1
В разработке включают `create_engine(url, echo=True)` и смотрят на простыню запросов. В тестах считают их и пишут `assert queries <= 3`. В рабочей системе трассировка показывает лесенку из одинаковых запросов: увидел лесенку, значит нашёл.
```

## Что запомнить

- `ForeignKey` хранит связь, `relationship` даёт удобное поле.
- Ленивая загрузка в цикле это N+1 запросов.
- Связанное берут сразу: `selectinload`, `joinedload`.
