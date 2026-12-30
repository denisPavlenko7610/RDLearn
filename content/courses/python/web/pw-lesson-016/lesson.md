# Миграции: переделать базу и не потерять жителей

`create_all` создаёт таблицы, но готовую не изменит. Добавил поле в класс, а в базе его нет. Изменения таблиц проводят **миграциями**: пронумерованными шагами, которые помнит сама база.

## Архив Горизонта

Арсен решил добавить дому балкон. По книге полагалось снести дом и построить заново, уже с балконом. Жильцы дочитали книгу до этого места и спрятали её.

## Идея на двадцати строках

Соберём крошечный механизм миграций руками. Настоящий устроен так же.

```fastapi run
from sqlalchemy import create_engine, inspect, text

engine = create_engine("sqlite:///house.db")

migrations = {
    "001": "CREATE TABLE flats (id INTEGER PRIMARY KEY, owner TEXT NOT NULL)",
    "002": "ALTER TABLE flats ADD COLUMN balcony BOOLEAN NOT NULL DEFAULT 0",
}


def upgrade(limit: str = "999") -> None:
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE IF NOT EXISTS versions (number TEXT)"))
        done = set(connection.scalars(text("SELECT number FROM versions")))
        for number, sql in migrations.items():
            if number not in done and number <= limit:
                connection.execute(text(sql))
                connection.execute(text("INSERT INTO versions VALUES (:n)"), {"n": number})
                print("применили", number)


upgrade("001")
with engine.begin() as connection:
    connection.execute(text("INSERT INTO flats (owner) VALUES ('Рен')"))

upgrade()
upgrade()
with engine.begin() as connection:
    print(connection.execute(text("SELECT * FROM flats")).all())
print([column["name"] for column in inspect(engine).get_columns("flats")])
```

```text output
применили 001
применили 002
[(1, 'Рен', 0)]
['id', 'owner', 'balcony']
```

Рен остался жить, балкон появился, а третий запуск ничего не сделал: таблица **`versions`** помнит пройденное.

```quiz pw-q-161
Зачем у новой колонки `DEFAULT 0`?
- [x] Иначе старым строкам нечего туда записать
- [ ] Чтобы было быстрее
- [ ] Это просто комментарий
> Обязательная колонка без значения по умолчанию не добавится, если в таблице уже есть строки.
```

## Alembic делает то же, но всерьёз

**Alembic** сравнивает твои классы с базой и сам пишет черновик шага.

```bash
pip install alembic
alembic init migrations
alembic revision --autogenerate -m "add balcony"
alembic upgrade head
```

Файл миграции это обычный Python с двумя функциями:

```python
revision = "8c1f2a"
down_revision = "41b7e0"


def upgrade() -> None:
    op.add_column("flats", sa.Column("balcony", sa.Boolean(), server_default="0", nullable=False))


def downgrade() -> None:
    op.drop_column("flats", "balcony")
```

- **`down_revision`** указывает на прошлый шаг. Так получается цепочка.
- Черновик всегда читают глазами: переименование Alembic видит как «удалить и создать», а это потеря данных.
- Файлы миграций лежат в репозитории рядом с кодом.

```bug pw-q-162
После этой миграции пропали все имена. Какая строка виновата?
---
def upgrade() -> None:
    op.add_column("flats", sa.Column("tenant", sa.String()))
    op.drop_column("flats", "owner") <-
> Хотели переименовать, а удалили. Нужен `op.alter_column("flats", "owner", new_column_name="tenant")`.
```

## Без остановки сервера

Пока идёт выпуск, старая и новая версии кода работают вместе. Обе должны понимать базу.

```order pw-q-163
Как переименовать колонку, не уронив сервер?
1. Добавить новую колонку, старую не трогать
2. Код пишет в обе, читает старую
3. Перенести старые значения
4. Код читает новую
5. Удалить старую колонку
> Это зовут «расширить и сжать». Каждый шаг отдельный выпуск, и с любого можно вернуться.
```

```compare fastapi
alembic revision --autogenerate -m "add balcony"
=== aspnet
dotnet ef migrations add AddBalcony
> Миграция это класс на C#, а Entity Framework хранит ещё и снимок модели.
=== express
npx prisma migrate dev --name add-balcony
> Prisma пишет обычный SQL. На сервере зовут `prisma migrate deploy`.
=== django
python manage.py makemigrations && python manage.py migrate
> Миграции встроены, а про переименование Django спросит сам.
=== spring
V2__add_balcony.sql
> Flyway применяет файлы SQL по номерам при запуске приложения.
```

```work
Кто запускает миграции
На сервере их выполняет отдельный шаг выпуска, **один раз**, до новых экземпляров кода. Если звать `alembic upgrade` при старте каждого из десяти серверов, они подерутся. Перед большой миграцией её прогоняют на копии рабочей базы: на пустой таблице быстро всё, а на ста миллионах строк `ALTER` может запереть таблицу на час.
```

## Что запомнить

- Миграция это пронумерованный шаг, база помнит пройденные.
- Черновик Alembic читают: переименование легко превращается в удаление.
- Опасные изменения делят на несколько выпусков.
