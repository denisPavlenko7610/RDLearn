# Честное «не знаю»

Модель просили не выдумывать, и обычно она не выдумывает. «Обычно» для денег и правил мало. Добавим **проверку кодом**: у каждого ответа есть ссылки, ссылки настоящие, а все числа взяты из источников. Не прошёл, получает одну попытку исправиться. Не исправился, говорим «не знаю».

## Архив Горизонта

Помощник уверенно сказал: «Штраф сорок монет». Вера попросила показать, где. Он показал на листок, а там было четырнадцать. «Ты не соврал, — сказала Вера. — Ты поспешил. Прочти ещё раз вслух».

## Что можно проверить без модели

```python change src/archivist/answer.py
 def cited(text: str) -> set[int]:
     return {int(number) for number in re.findall(r"\[(\d+)\]", text)}
 
 
+def find_problems(text: str, sources: list[Source]) -> list[str]:
+    """What can be checked without a model: every reference is real and every number comes from the sources."""
+    if UNKNOWN in text.upper():
+        return []
+    numbers = cited(text)
+    if not numbers:
+        return ["нет ни одной ссылки на источник"]
+    problems = [f"источника [{number}] нет" for number in sorted(numbers - {source.number for source in sources})]
+    seen = " ".join(source.text for source in sources if source.number in numbers)
+    known = set(re.findall(r"\d+", seen))
+    said = dict.fromkeys(re.findall(r"\d+", re.sub(r"\[\d+\]", "", text)))
+    return problems + [f"числа {number} нет в указанных источниках" for number in said if number not in known]
+
+
```

Числа ищем только в **указанных** источниках. Число из второго источника при ссылке на первый тоже ошибка: человек нажмёт и не найдёт.

```python run
import re

def wrong_numbers(text, sources):
    cited = {int(n) for n in re.findall(r"\[(\d+)\]", text)}
    known = set(re.findall(r"\d+", " ".join(sources[n] for n in cited if n in sources)))
    return [n for n in re.findall(r"\d+", re.sub(r"\[\d+\]", "", text)) if n not in known]

SOURCES = {1: "Место для животного стоит 15 монет.", 2: "Справка не старше 5 дней."}
print(wrong_numbers("Место стоит 15 монет [1].", SOURCES))
print(wrong_numbers("Место стоит 50 монет [1].", SOURCES))
print(wrong_numbers("Справка живёт 5 дней [1].", SOURCES))
```

```text output
[]
['50']
['5']
```

```quiz av-q-1401
Вопрос был «кошка весом 5 кг», а в правиле «до 8 кг». Ответ: «Да, 5 кг меньше 8 кг [1]». Что скажет наша проверка?
- [ ] Всё хорошо
- [x] Числа 5 нет в источнике, хотя ответ верный
- [ ] Упадёт с ошибкой
> Ложная тревога. Числа из самого вопроса тоже надо считать известными. Простая правка, и она прямо сейчас.
```

```python change src/archivist/answer.py
-def find_problems(text: str, sources: list[Source]) -> list[str]:
-    """What can be checked without a model: every reference is real and every number comes from the sources."""
+def find_problems(text: str, sources: list[Source], question: str = "") -> list[str]:
+    """What can be checked without a model: every reference is real and no number is made up."""
     if UNKNOWN in text.upper():
```

```python change src/archivist/answer.py
-    known = set(re.findall(r"\d+", seen))
+    known = set(re.findall(r"\d+", f"{seen} {question}"))
```

## Одна попытка исправиться

Модели возвращают её ответ и **точную** причину. «Числа 50 нет в указанных источниках» помогает куда лучше, чем «подумай ещё раз».

```python change src/archivist/prompts.py
 SOURCE = """\
 <источник номер="{number}" документ="{document}" страница="{page}" раздел="{heading}">
 {text}
 </источник>"""
+
+REPAIR = """\
+В ответе ошибки: {problems}.
+Перечитай источники и ответь заново по тем же правилам. Не получается исправить, напиши: НЕ ЗНАЮ."""
```

```python change src/archivist/answer.py
-    reply = await models.chat(build_messages(question, sources))
-    return read_answer(reply.text, sources)
+    messages = build_messages(question, sources)
+    text = (await models.chat(messages)).text
+    if problems := find_problems(text, sources, question):
+        text = await repair(models, messages, text, problems)
+        if find_problems(text, sources, question):
+            return NOTHING
+    return read_answer(text, sources)
+
+
+async def repair(models: Models, messages: list[Message], text: str, problems: list[str]) -> str:
+    """One more try with the exact reason. A second lie means that the model does not know."""
+    request = prompts.REPAIR.format(problems="; ".join(problems))
+    said = [{"role": "assistant", "content": text}, {"role": "user", "content": request}]
+    return (await models.chat([*messages, *said])).text
```

```diagram
Ответ модели <data> | текст с номерами

Проверка <step> | ссылки и числа

Исправление <step> | один раз, с причиной

Человеку <data> | ответ с источниками
Не знаю <data> | честно
---
Ответ модели -> Проверка
Проверка -> Человеку: всё сошлось
Проверка -> Исправление: нашли ошибку
Исправление -> Проверка
Проверка -> Не знаю: второй раз подряд
---
1. Ответ модели > Проверка: Доли миллисекунды, без денег.
2. Проверка > Человеку: Так заканчивается большинство вопросов.
3. Проверка > Исправление: Говорим, что именно не так.
4. Проверка > Не знаю: Лучше промолчать, чем соврать о деньгах.
> Петля короткая и с выходом. Бесконечных попыток не бывает.
```

```bug av-q-1402
Счёт за модель вырос втрое, а ответы не стали лучше. Где утечка?
---
while problems := find_problems(text, sources): <-
    text = await repair(models, messages, text, problems)
return read_answer(text, sources)
> Если ответа в источниках нет, модель будет «исправляться» вечно. Предел попыток обязателен, и одной обычно хватает.
```

```predict av-q-1403
Первый ответ верен в 94% случаев, исправление спасает половину остальных. Сколько процентов дойдёт до человека ответом?
---
print(94 + (100 - 94) // 2)
= 97
> Остальные три процента увидят «не знаю». Эти вопросы и нужно читать в понедельник утром.
```

## Чего код не увидит

Проверка ловит числа и ссылки, но не смысл: «собакам **не** нужен поводок [1]» она пропустит. Можно спросить вторую модель: «следует ли это из источника?» Это дороже и медленнее, поэтому такую проверку мы поставим в **замер** ответов, а не на каждый вопрос.

```pairs av-q-1404
Соедини выдумку и того, кто её поймает.
Место стоит 50 монет [1] = сверка чисел
Так сказано в [9] = сверка ссылок
Собакам не нужен поводок [1] = модель-судья в замере
Правило было верным до марта = человек или дата документа
> Ни один слой не ловит всё. Каждый следующий дороже, поэтому стоят они по порядку.
```

```python change tests/test_answer.py
-from archivist.answer import ask
+from archivist.answer import ask, find_problems
+from archivist.sources import Source
 from tests.samples import ScriptedModels
```

```python change tests/test_answer.py
 async def test_i_do_not_know_is_an_answer(archive: AsyncClient, db: AsyncSession):
     answer = await ask(db, ScriptedModels("не знаю."), "Есть ли бассейн?")
 
     assert (answer.known, answer.sources) == (False, [])
+
+
+@pytest.mark.parametrize(
+    ("text", "problems"),
+    [
+        ("Место стоит 15 монет [1].", []),
+        ("Кошка весом 5 кг поедет в каюте, предел 8 кг [2].", []),
+        ("НЕ ЗНАЮ", []),
+        ("Место стоит 15 монет.", ["нет ни одной ссылки на источник"]),
+        ("Место стоит 50 монет [1].", ["числа 50 нет в указанных источниках"]),
+        ("Место стоит 15 монет [2].", ["числа 15 нет в указанных источниках"]),
+        ("Так написано [1][9].", ["источника [9] нет"]),
+    ],
+)
+def test_made_up_numbers_and_references_are_noticed(text: str, problems: list[str]):
+    texts = ["Место для животного стоит 15 монет.", "Кошка до 8 кг едет в каюте."]
+    sources = [Source(number, None, "pets.md", 1, "", text) for number, text in enumerate(texts, 1)]
+
+    assert find_problems(text, sources, "Кошка весом 5 кг, сколько стоит?") == problems
+
+
+async def test_the_model_gets_one_chance_to_correct_itself(archive: AsyncClient, db: AsyncSession):
+    models = ScriptedModels("Место стоит 50 монет [1].", "Место стоит 15 монет [1].")
+
+    answer = await ask(db, models, "Сколько стоит место для собаки?")
+
+    assert answer.text == "Место стоит 15 монет [1]."
+    assert "числа 50 нет" in models.asked[1][-1]["content"]
+
+
+async def test_a_second_lie_is_not_shown(archive: AsyncClient, db: AsyncSession):
+    models = ScriptedModels("Место стоит 50 монет [1].", "Точно 50 монет [1].")
+
+    assert (await ask(db, models, "Сколько стоит место для собаки?")).known is False
```

```fill av-q-1405
«Не знаю» показывают человеку вместе с…
---
message = NOTHING.text + "[[ Попробуй спросить другими словами.| Ошибка 500.| Ты сам виноват.]]"
> Отказ без следующего шага это тупик. Хорошее «не знаю» подсказывает: переспроси, посмотри похожее, спроси человека.
```

```quiz av-q-1406
Доля «не знаю» выросла с 5% до 30% за день. Первая мысль?
- [ ] Модель поумнела
- [ ] Люди стали спрашивать хуже
- [x] Что-то сломалось до модели: поиск, векторы или чтение документов
> Это число стоит на панели рядом с ошибками. Для помощника оно и есть «сервис лежит».
```

```work
Расскажи про самый неприятный ответ
«Был ли случай, когда ваша система соврала?» Хороший ответ не «нет». Хороший: «Да, назвала старую цену, 12 вместо 15. Нашёл причину: в архиве лежали обе версии документа. Добавил сверку чисел и пометку старых документов, а случай лёг в набор проверок». Три действия, и ни одного «попросил модель быть внимательнее». Сохрани свой такой случай, он обязательно случится на этой неделе.
```

## Что запомнить

- Ссылки и числа проверяет код, мгновенно и бесплатно.
- Одна попытка исправиться с точной причиной, потом честное «не знаю».
- Доля «не знаю» это главный градусник помощника.
