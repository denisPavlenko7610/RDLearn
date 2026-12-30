# Коробка и настройки

«У меня работает» означает: на моём компьютере случайно стоят нужные версии. **Образ** кладёт в коробку программу вместе со всем, что ей нужно. Коробка одна и та же везде, а отличаются только **настройки**, которые дают снаружи.

## Архив Горизонта

Арсен три часа искал, почему помощник на складе отвечает по-французски. Оказалось, на складской машине язык системы был французским. «Едем вместе с машиной», — решил Арсен и уложил её в ящик.

## Слои

Каждая строка `Dockerfile` это слой. Изменилась строка, пересобирается она и **всё ниже**. Поэтому редкое кладут выше, частое ниже.

```python run
LAYERS = [("система", 30), ("зависимости", 90), ("код", 2)]

def build(changed, layers=LAYERS):
    names = [name for name, _ in layers]
    start = names.index(changed)
    return sum(seconds for _, seconds in layers[start:])

print("правка кода:", build("код"), "с")
print("новая библиотека:", build("зависимости"), "с")
mixed = [("система", 30), ("код", 2), ("зависимости", 90)]
print("код выше зависимостей:", build("код", mixed), "с")
```

```text output
правка кода: 2 с
новая библиотека: 92 с
код выше зависимостей: 92 с
```

```dockerfile
FROM python:3.14-slim AS build
WORKDIR /src
COPY requirements.lock ./
RUN python -m venv /opt/venv && /opt/venv/bin/pip install -r requirements.lock
COPY app ./app

FROM python:3.14-slim
RUN useradd --system --uid 10001 app
COPY --from=build /opt/venv /opt/venv
COPY --from=build /src/app /srv/app
WORKDIR /srv
ENV PATH=/opt/venv/bin:$PATH PYTHONUNBUFFERED=1
USER 10001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```quiz le-q-6301
Зачем здесь два этапа `FROM`?
- [x] Инструменты сборки остаются в первом, в работу уходит только нужное
- [ ] Чтобы сервис запустился дважды
- [ ] Так требует Python
> Образ меньше, скачивается быстрее, и в нём меньше чужих программ, в которых найдут дыру.
```

```bug le-q-6302
Любая правка в коде ставит все библиотеки заново. Какая строка виновата?
---
FROM python:3.14-slim
COPY . /srv <-
RUN pip install -r /srv/requirements.lock
CMD ["uvicorn", "app.main:app"]
> Код изменился, слой `COPY . ` стал другим, и всё ниже пересобирается. Сначала копируют один файл со списком.
```

## Что в образ не кладут

```pairs le-q-6303
Соедини вещь и место, где ей быть.
Ключ поставщика модели = секрет, который дают при запуске
Веса модели на 20 ГБ = общий диск или хранилище файлов
Документы для поиска = база
Папки .git и .venv = в .dockerignore, их не нужно нигде
> Ключ, однажды попавший в слой, остаётся там навсегда, даже если удалить его следующей строкой.
```

```quiz le-q-6304
Ключ положили в образ, а строкой ниже удалили. Можно ли его достать?
- [ ] Нет, он удалён
- [x] Да: прошлый слой сохранился целиком
- [ ] Только владельцу
> Такой ключ считают украденным: его отзывают и выпускают новый.
```

## Настройки снаружи

Программа одна, а стенды разные. Всё, чем они отличаются, приходит через переменные окружения и **проверяется при старте**.

```python run
import os
from dataclasses import dataclass

@dataclass(frozen=True)
class Settings:
    model: str
    database: str
    max_tokens: int
    model_key: str

    @classmethod
    def load(cls, env):
        problems, values = [], {}
        for name, kind in {"model": str, "database": str, "max_tokens": int, "model_key": str}.items():
            raw = env.get(f"PORT_{name.upper()}")
            try:
                values[name] = kind(raw) if raw else problems.append(f"{name}: не задано")
            except ValueError:
                problems.append(f"{name}: не число «{raw}»")
        if problems:
            raise SystemExit("Настройки: " + "; ".join(problems))
        return cls(**values)

    def __repr__(self):
        return f"Settings({self.model}, {self.max_tokens}, ключ …{self.model_key[-2:]})"

print(Settings.load({"PORT_MODEL": "малая", "PORT_DATABASE": "db", "PORT_MAX_TOKENS": "800", "PORT_MODEL_KEY": "sk-1234"}))
try:
    Settings.load({"PORT_MODEL": "малая", "PORT_MAX_TOKENS": "много"})
except SystemExit as error:
    print(error)
```

```text output
Settings(малая, 800, ключ …34)
Настройки: database: не задано; max_tokens: не число «много»; model_key: не задано
```

Все беды сразу, а не по одной за перезапуск. И ключ не попадёт в журнал, даже если настройки случайно напечатать. В проектах для этого берут `pydantic-settings` и `SecretStr`.

```quiz le-q-6305
Настройка забыта. Когда программа должна об этом сказать?
- [x] При старте, и не запуститься
- [ ] Когда придёт первый человек
- [ ] Записать в журнал и работать
> Упасть сразу дёшево: выкатка остановится, старая версия продолжит работать.
```

```predict le-q-6306
Значение не задано в окружении. Что напечатает эта строка?
---
env = {"DEBUG": "false"}
print(bool(env["DEBUG"]))
= True
> Любая непустая строка истинна. Поэтому «да» и «нет» разбирают явно: `value.lower() in {"1", "true", "yes"}`.
```

## Уйти красиво

При обновлении контейнер получает сигнал `SIGTERM` и обычно десять секунд. За это время нужно перестать брать новое и закончить начатое. А ответ модели идёт тридцать секунд.

```python run
def shutdown(active, grace):
    finished = [name for name, left in active.items() if left <= grace]
    cut = [name for name in active if name not in finished]
    return {"успеют": finished, "оборвутся": cut}

answers = {"Лада": 4, "Рен": 25, "Кай": 9}
print(shutdown(answers, grace=10))
print(shutdown(answers, grace=40))
```

```text output
{'успеют': ['Лада', 'Кай'], 'оборвутся': ['Рен']}
{'успеют': ['Лада', 'Рен', 'Кай'], 'оборвутся': []}
```

```fill le-q-6307
Дать контейнеру больше времени на прощание.
---
services:
  api:
    [[stop_grace_period|restart|healthcheck]]: 40s
> И ещё одно условие: команда в `CMD` записана списком. В виде строки сигнал получит оболочка, а не сервер.
```

## Весь стенд одной командой

```yaml
services:
  api:
    build: .
    env_file: .env
    ports: ["127.0.0.1:8000:8000"]
    depends_on:
      db: {condition: service_healthy}
  worker:
    build: .
    env_file: .env
    command: ["python", "-m", "app.worker"]
  db:
    image: pgvector/pgvector:pg18
    environment: {POSTGRES_PASSWORD: "${DB_PASSWORD:?задай в .env}"}
    volumes: ["data:/var/lib/postgresql"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
volumes:
  data:
```

Один образ, две роли: сервис и работник отличаются только командой. Новый человек в команде пишет `docker compose up` и через минуту работает.

```order le-q-6308
Расставь строки Dockerfile от редкого к частому.
1. FROM с точной версией
2. список зависимостей
3. установка зависимостей
4. код
5. команда запуска
> Правка кода трогает только последние два слоя.
```

```work
Закрепить всё, что может измениться
Библиотеки закрепляют файлом с точными версиями: `uv.lock` или `requirements.lock`. С моделью то же: в настройках стоит имя с датой, а не «последняя». Иначе однажды утром сервис ведёт себя иначе, хотя никто ничего не выкатывал. Обновления при этом не бросают: раз в неделю бот предлагает новые версии, а набор проверок из прошлого раздела решает, можно ли их брать.
```

## Что запомнить

- Редкое в слоях выше, код ниже, в работу идёт второй этап.
- Секретов и весов в образе нет, настройки проверяются при старте.
- Контейнеру дают время закончить ответы, а версии всего, включая модель, закреплены.
