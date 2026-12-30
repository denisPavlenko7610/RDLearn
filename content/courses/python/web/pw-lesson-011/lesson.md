# Настройки снаружи кода

Адрес базы на ноутбуке один, на сервере другой, а пароль вообще никому нельзя показывать. Поэтому настройки берут из **переменных окружения**, а не из кода.

## Архив Горизонта

Марк написал пароль от сейфа прямо на сейфе. Мелко. Потом сфотографировал сейф для газеты. Крупно.

## Класс с настройками

Библиотека **pydantic-settings** работает как модель, только данные берёт из окружения.

```fastapi run
import os

from pydantic_settings import BaseSettings

# На сервере это делает система, здесь притворимся ею.
os.environ["DATABASE_URL"] = "sqlite:///city.db"
os.environ["PAGE_SIZE"] = "50"


class Settings(BaseSettings):
    database_url: str
    page_size: int = 20
    debug: bool = False


settings = Settings()
print(settings.database_url)
print(settings.page_size + 1)
print(settings.debug)
```

```text output
sqlite:///city.db
51
False
```

- Поле `page_size` ищется в переменной `PAGE_SIZE`: регистр не важен.
- Значения приходят текстом, а становятся числом и правдой по типу.
- Нет обязательной настройки, и программа **не запустится**. Это хорошо: лучше упасть сразу, чем ночью на первом заказе.

```fastapi run
from pydantic import ValidationError
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    secret_key: str
    port: int = 8000


try:
    Settings()
except ValidationError as error:
    for problem in error.errors():
        print(problem["loc"][0], "->", problem["msg"])
```

```text output
secret_key -> Field required
```

```quiz pw-q-111
Где на сервере задают `DATABASE_URL`?
- [ ] В `settings.py`, в значении по умолчанию
- [x] В настройках сервера или контейнера
- [ ] В файле `.env` в репозитории
> Код одинаковый везде, меняется только окружение вокруг него.
```

## Файл .env и секреты

На своём компьютере переменные удобно держать в файле **`.env`**. Он всегда в `.gitignore`, а рядом лежит `.env.example` с именами без значений.

```fastapi run
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

Path(".env").write_text("SAFE_CODE=0451\nSAFE_OWNER=Марк\n")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="SAFE_")

    owner: str
    code: SecretStr


settings = Settings()
print(settings)
print("открываем:", settings.code.get_secret_value() == "0451")
```

```text output
owner='Марк' code=SecretStr('**********')
открываем: True
```

**`SecretStr`** печатается звёздочками. Случайный `print(settings)` в журнале больше не беда.

```bug pw-q-112
Секрет всё равно попал в репозиторий. Какая строка виновата?
---
class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")
    database_url: str
    secret_key: str = "city-secret-2027" <-
> Значение по умолчанию это код. Секретам умолчания не дают: нет переменной, нет запуска.
```

## Отдать настройки маршрутам

Настройки читают один раз и раздают через `Depends`: так их легко подменить в тесте.

```fastapi run
from functools import lru_cache
from typing import Annotated

from fastapi import Depends, FastAPI
from pydantic_settings import BaseSettings

app = FastAPI()


class Settings(BaseSettings):
    city: str = "Горизонт"


@lru_cache
def get_settings() -> Settings:
    print("читаем настройки")
    return Settings()


@app.get("/about")
def about(settings: Annotated[Settings, Depends(get_settings)]):
    return {"город": settings.city}
---
GET /about

GET /about
```

```text output
GET /about
читаем настройки
200 OK
{"город":"Горизонт"}

GET /about
200 OK
{"город":"Горизонт"}
```

`lru_cache` запомнил ответ: во второй раз окружение уже не читали.

```compare fastapi
class Settings(BaseSettings):
    page_size: int = 20
=== aspnet
builder.Services.Configure<ShopOptions>(builder.Configuration.GetSection("Shop"));
> `appsettings.json` и переменные окружения складываются слоями, сверху побеждают переменные.
=== express
const env = z.object({ PAGE_SIZE: z.coerce.number().default(20) }).parse(process.env);
> Готового класса нет, схему окружения часто пишут на Zod.
=== django
PAGE_SIZE = int(os.environ.get("PAGE_SIZE", "20"))
> Настройки это модуль `settings.py`. Проверку типов пишут сами или берут django-environ.
=== spring
@ConfigurationProperties("shop") record ShopProperties(int pageSize) {}
> Значения приходят из `application.yml` и переменных окружения.
```

```work
Секрет, который уже утёк
Если ключ попал в коммит, удалить строку мало: он остался в истории. Правило одно: ключ сразу **отзывают и выпускают новый**. А чтобы не доводить, на репозиторий ставят поиск секретов, и коммит с ключом просто не проходит. В больших системах секреты хранит отдельная служба, например Vault.
```

## Что запомнить

- `BaseSettings` читает окружение и проверяет типы.
- `.env` в `.gitignore`, секреты без значений по умолчанию.
- `SecretStr` не даёт секрету попасть в журнал.
