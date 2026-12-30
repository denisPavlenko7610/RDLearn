# Дверь к моделям

Проекту нужны две способности модели: превращать текст в **вектор** и **отвечать**. Поставим для них одну дверь. За ней может быть бесплатная модель на твоём компьютере, облако или **подделка**, которая ничего не весит и всегда отвечает одинаково. Подделка нужна не только тестам: с ней проект запустит любой за минуту.

## Архив Горизонта

Марк повесил в архиве окошко с надписью «Спросить». Иона носит туда вопросы. Кто сидит за окошком, она не знает: в понедельник профессор, во вторник студент, в день проверки сам Марк с табличкой «я профессор». Вопросы и ответы не поменялись ни разу.

## Что за дверью

Почти все поставщики и локальные серверы понимают один и тот же вид запросов, тот, что придумала OpenAI. Возьмём их библиотеку и дадим ей **свой адрес**.

```bash
uv add openai
ollama pull bge-m3
ollama pull qwen3:8b
```

`bge-m3` превращает текст на ста языках в вектор из 1024 чисел, `qwen3:8b` отвечает. Обе бесплатны и работают без интернета. Слабый компьютер? Возьми модель поменьше или начни с подделки, она в конце урока.

```ini change pyproject.toml
     "fastapi>=0.170",
+    "openai>=3.76",
     "pgvector>=0.5",
```

```python change src/archivist/settings.py
 from pathlib import Path
 
+from pydantic import SecretStr
 from pydantic_settings import BaseSettings, SettingsConfigDict
```

```python change src/archivist/settings.py
     files_dir: Path = Path("data/files")
     max_file_mb: int = 20
+
+    # Any service with the OpenAI kind of requests fits. "fake" works without a model at all.
+    model_url: str = "http://localhost:11434/v1"
+    model_key: SecretStr = SecretStr("ollama")
+    embedding_model: str = "bge-m3"
+    chat_model: str = "qwen3:8b"
```

```ini file .env.example
# Copy this file to .env and change what differs on your computer.
ARCHIVIST_FILES_DIR=data/files

# Ollama on your computer. Write "fake" to look around without any model.
ARCHIVIST_MODEL_URL=http://localhost:11434/v1
ARCHIVIST_MODEL_KEY=ollama
ARCHIVIST_EMBEDDING_MODEL=bge-m3
ARCHIVIST_CHAT_MODEL=qwen3:8b
```

```quiz av-q-801
Ключ лежит в `SecretStr`, а не в обычной строке. Что это даёт?
- [x] Случайно напечатанные настройки покажут звёздочки вместо ключа
- [ ] Ключ шифруется
- [ ] Модель отвечает быстрее
> Чаще всего ключи утекают через журнал ошибок. Настоящее значение достают явно: `get_secret_value()`.
```

## Договор и настоящая модель

`Protocol` описывает, что умеет любой за дверью. Пока это одно умение, второе добавим вместе с ответами.

```python file src/archivist/llm.py
from typing import Protocol

from openai import AsyncOpenAI

from archivist.settings import Settings
from archivist.tables import EMBEDDING_SIZE

BATCH = 64


class Models(Protocol):
    """The only door to language models."""

    async def embed(self, texts: list[str]) -> list[list[float]]: ...


class RemoteModels:
    """Models behind the OpenAI kind of requests: Ollama, vLLM or a cloud."""

    def __init__(self, settings: Settings, client: AsyncOpenAI | None = None):
        self.settings = settings
        self.client = client or AsyncOpenAI(
            base_url=settings.model_url,
            api_key=settings.model_key.get_secret_value(),
            timeout=60,
            max_retries=2,
        )

    async def embed(self, texts: list[str]) -> list[list[float]]:
        vectors: list[list[float]] = []
        for start in range(0, len(texts), BATCH):
            answer = await self.client.embeddings.create(
                model=self.settings.embedding_model, input=texts[start : start + BATCH], encoding_format="float"
            )
            vectors += [item.embedding for item in sorted(answer.data, key=lambda item: item.index)]
        if any(len(vector) != EMBEDDING_SIZE for vector in vectors):
            raise ValueError(f"{self.settings.embedding_model} does not return {EMBEDDING_SIZE} numbers")
        return vectors


def open_models(settings: Settings) -> Models:
    if settings.model_url == "fake":
        from archivist.fakes import FakeModels

        return FakeModels()
    return RemoteModels(settings)
```

```python change src/archivist/tables.py
 from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
 
+# The size of a vector is a part of the schema: another model means a migration and reading everything again.
+EMBEDDING_SIZE = 1024
+
```

```pairs av-q-802
Соедини мелочь и её причину.
BATCH = 64 = тысяча кусков одним запросом не пройдёт, а по одному долго
sorted(..., key=index) = порядок ответов никто не обещал
max_retries=2 = сеть моргнула, и это не повод терять документ
проверка длины вектора = чужая модель сломается сразу, а не на вставке в базу
> Все четыре живут за дверью. Остальной проект о них не знает.
```

```predict av-q-803
Документ на 150 кусков. Сколько запросов уйдёт за векторами?
---
import math
print(math.ceil(150 / 64))
= 3
> Вместо ста пятидесяти. Дорога до сервера часто дольше самого расчёта.
```

## Подделка, от которой есть польза

Подделка для векторов не случайные числа. Она раскладывает слова по ячейкам: у текстов с общими словами векторы похожи. Синонимов не знает, зато бесплатна, мгновенна и **всегда одинакова**.

```python file src/archivist/fakes.py
import math
import re
import zlib

from archivist.tables import EMBEDDING_SIZE


class FakeModels:
    """Stands behind the door in tests and when somebody only wants to look around. It is free and always the same."""

    async def embed(self, texts: list[str]) -> list[list[float]]:
        return [self.vector(text) for text in texts]

    @staticmethod
    def vector(text: str) -> list[float]:
        """Texts with common words are close to each other. Synonyms are beyond its power."""
        vector = [0.01] + [0.0] * (EMBEDDING_SIZE - 1)
        for word in re.findall(r"\w{3,}", text.lower()):
            vector[zlib.crc32(word[:4].encode()) % EMBEDDING_SIZE] += 1
        length = math.hypot(*vector)
        return [value / length for value in vector]
```

```python run
import math, re, zlib

def vector(text, size=1024):
    result = [0.01] + [0.0] * (size - 1)
    for word in re.findall(r"\w{3,}", text.lower()):
        result[zlib.crc32(word[:4].encode()) % size] += 1
    length = math.hypot(*result)
    return [value / length for value in result]

def similarity(a, b):
    return round(sum(x * y for x, y in zip(vector(a), vector(b))), 2)

print(similarity("собака на палубе", "собаке на палубу"))
print(similarity("собака на палубе", "возврат билета"))
print(similarity("собака на палубе", "пёс на палубе"))
```

```text output
1.0
0.0
0.5
```

Первые четыре буквы заменяют корень слова: «собака» и «собаке» совпали. А «пёс» для подделки чужой: похожесть даёт только «палуба».

```quiz av-q-804
Почему тесты не ходят к настоящей модели?
- [ ] Она не умеет отвечать тестам
- [x] Медленно, на сервере проверок её нет, а ответ может измениться и сломать тест без причины
- [ ] Это запрещено
> Настоящую модель проверяют отдельно, набором вопросов. Тесты проверяют **наш** код вокруг неё.
```

```bug av-q-805
Тесты зелёные, а на сервере векторы другой длины и всё падает. Чего не проверили?
---
async def embed(self, texts):
    return [[0.1, 0.2, 0.3] for _ in texts] <-
> Подделка врёт о форме. Хорошая подделка соблюдает договор: ту же длину, тот же порядок, те же ошибки.
```

## Подключить и проверить дверь

```python change src/archivist/main.py
 from archivist.files import FileStore
+from archivist.llm import Models, open_models
 from archivist.settings import Settings
```

```python change src/archivist/main.py
-def create_app(settings: Settings | None = None) -> FastAPI:
+def create_app(settings: Settings | None = None, models: Models | None = None) -> FastAPI:
     app = FastAPI(title="Archivist", lifespan=lifespan)
     app.state.settings = settings or Settings()
+    app.state.models = models or open_models(app.state.settings)
     app.include_router(documents)
```

```python change tests/conftest.py
-    return Settings(database_url=database, files_dir=tmp_path / "files", _env_file=None)
+    return Settings(database_url=database, files_dir=tmp_path / "files", model_url="fake", _env_file=None)
```

Саму дверь тоже проверяем, но без сети: библиотеке подсунут ненастоящий HTTP, который отвечает **в обратном порядке**.

```python file tests/test_llm.py
import json

import httpx2
import pytest
from openai import AsyncOpenAI, DefaultAsyncHttpxClient

from archivist.fakes import FakeModels
from archivist.llm import RemoteModels
from archivist.settings import Settings
from archivist.tables import EMBEDDING_SIZE

pytestmark = pytest.mark.anyio


def connect(answer) -> RemoteModels:
    http = DefaultAsyncHttpxClient(transport=httpx2.MockTransport(answer))
    client = AsyncOpenAI(base_url="http://models/v1", api_key="test", http_client=http, max_retries=0)
    return RemoteModels(Settings(_env_file=None), client)


async def test_vectors_come_in_batches_and_in_the_order_of_texts():
    sizes = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        texts = json.loads(request.content)["input"]
        sizes.append(len(texts))
        data = [
            {"object": "embedding", "index": index, "embedding": [float(text)] * EMBEDDING_SIZE}
            for index, text in enumerate(texts)
        ]
        return httpx2.Response(200, json={"object": "list", "model": "bge-m3", "data": data[::-1]})

    vectors = await connect(answer).embed([str(number) for number in range(100)])

    assert sizes == [64, 36]
    assert [vector[0] for vector in vectors] == list(range(100))


async def test_a_model_with_another_size_is_noticed_at_once():
    def answer(request: httpx2.Request) -> httpx2.Response:
        data = [{"object": "embedding", "index": 0, "embedding": [1.0, 2.0]}]
        return httpx2.Response(200, json={"object": "list", "model": "bge-m3", "data": data})

    with pytest.raises(ValueError, match="1024"):
        await connect(answer).embed(["text"])


async def test_the_fake_keeps_the_contract():
    vectors = await FakeModels().embed(["собака", "собаке", ""])

    assert {len(vector) for vector in vectors} == {EMBEDDING_SIZE}
    assert vectors[0] == vectors[1] != vectors[2]
```

```fill av-q-806
Завтра захочется другого поставщика, у которого запросы устроены совсем иначе. Что придётся написать?
---
class OtherModels:
    async def [[embed|connect|main]](self, texts): ...
> Ещё один класс с теми же методами. Ни поиск, ни работник, ни страница не изменятся.
```

```order av-q-807
Расставь, как переехать на другую модель для векторов.
1. проверить новую на наборе вопросов
2. миграция с новой длиной вектора
3. пересчитать векторы всех кусков
4. переключить настройку
> Векторы двух моделей несравнимы, даже если длина совпала. Поэтому пересчитывают **всё**.
```

```work
Режим «fake» покажет, как ты относишься к людям
Проверяющий скачает проект вечером, без ключей и без видеокарты. Если запуск требует аккаунта в облаке, он закроет вкладку. С `ARCHIVIST_MODEL_URL=fake` он за минуту загрузит документ, задаст вопрос и увидит, как всё устроено, а потом решит, ставить ли модель. То же самое скажут спасибо твои тесты, твой CI и ты сам в поезде без интернета.
```

## Что запомнить

- Одна дверь к моделям, адрес и имя в настройках.
- Подделка соблюдает договор, бесплатна и всегда одинакова.
- Длина вектора часть схемы: смена модели это пересчёт всего.
