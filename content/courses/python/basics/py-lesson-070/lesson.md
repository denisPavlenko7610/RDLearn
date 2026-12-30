# Итоговый проект: анализатор

Соберём из изученного маленький инструмент для игровых данных.

## Архив Горизонта

К запуску симулятора Дельте нужен был отчёт по боям: кто слишком силён и что говорят данные.

## Разделяй на части

```python run
import json

def load(text):
    return json.loads(text)

def analyze(fights):
    wins = {}
    for fight in fights:
        wins[fight["winner"]] = wins.get(fight["winner"], 0) + 1
    return wins

def report(wins):
    return "\n".join(f"{name}: {count}" for name, count in sorted(wins.items()))

data = '[{"winner": "танк"}, {"winner": "лучник"}, {"winner": "танк"}]'
print(report(analyze(load(data))))
```

```text output
лучник: 1
танк: 2
```

Три части: чтение, расчёт, отчёт. Расчёт не знает, откуда данные и куда пойдёт ответ, поэтому его легко тестировать.

```diagram
load <step> | текст → список боёв
analyze <step> | список → числа
report <step> | числа → текст

---
load -> analyze: бои
analyze -> report: победы
> Каждая часть знает только свои вход и выход. Любую можно заменить.
```

```pairs
Соедини будущее изменение с частью, которую придётся менять.
бои приходят из базы, а не из файла = только load
нужна доля побед = только analyze
отчёт теперь в HTML = только report
всё сразу = структура выбрана неудачно
> По тому, сколько мест трогает одна правка, и судят о структуре.
```

Начнём с данных. Чужие записи проверяем на входе, дальше им можно верить.

```python run
import json
from dataclasses import dataclass

@dataclass(frozen=True)
class Fight:
    winner: str
    loser: str
    seconds: int

def load(text):
    fights, broken = [], []
    for number, row in enumerate(json.loads(text), start=1):
        try:
            fight = Fight(row["winner"], row["loser"], int(row["seconds"]))
            if fight.winner == fight.loser or fight.seconds <= 0:
                raise ValueError("так не бывает")
        except (KeyError, TypeError, ValueError) as error:
            broken.append(f"бой {number}: {type(error).__name__} {error}")
        else:
            fights.append(fight)
    return fights, broken

fights, broken = load("""[
    {"winner": "танк", "loser": "лучник", "seconds": 40},
    {"winner": "танк", "seconds": 12},
    {"winner": "маг", "loser": "маг", "seconds": 5}
]""")
print(fights)
print(broken)
```

```text output
[Fight(winner='танк', loser='лучник', seconds=40)]
["бой 2: KeyError 'loser'", 'бой 3: ValueError так не бывает']
```

```quiz py-q-922
Почему плохие бои не роняют программу, но и не пропадают молча?
- [ ] Их исправляют
- [ ] Их считают ничьёй
- [x] Их собирают отдельно и показывают в отчёте
> Дельта увидит и ответ, и сколько записей в него не вошло.
```

```predict py-q-923
Что выведет программа?
---
from collections import Counter

fights = [("танк", "лучник"), ("танк", "маг"), ("маг", "лучник")]
wins = Counter(winner for winner, _ in fights)
played = Counter(name for fight in fights for name in fight)
print({name: f"{wins[name] / n:.0%}" for name, n in sorted(played.items())})
= {'лучник': '0%', 'маг': '50%', 'танк': '100%'}
> У лучника побед нет, но `Counter` ответил нулём, а не ошибкой. Поэтому он и попал в отчёт.
```

## Тесты и модель по краям

```python run
def analyze(fights):
    wins = {}
    for fight in fights:
        wins[fight["winner"]] = wins.get(fight["winner"], 0) + 1
    return wins

assert analyze([]) == {}
assert analyze([{"winner": "танк"}]) == {"танк": 1}

def comment(model, wins):
    return model(f"Прокомментируй: {wins}")

print(comment(lambda prompt: "танк побеждает чаще", {"танк": 2}))
```

```text output
танк побеждает чаще
```

Модель добавляют отдельным адаптером. Цифры считает код, модель только объясняет их, и в тестах она подставная. Дальше то же оборачивают в команду с `argparse` и читают файл.

```order py-q-261
Расставь путь данных в анализаторе.
1. прочитать файл
2. проверить записи
3. посчитать статистику
4. вывести отчёт
> Проверка стоит сразу после чтения.
```

```quiz py-q-262
Кому доверить подсчёт побед?
- [x] Обычному коду: результат точный и проверяемый
- [ ] Языковой модели
- [ ] Человеку вручную
> Модель годится для объяснения, а не для счёта.
```

```fastapi run
from collections import Counter
import pytest

def winrates(fights):
    wins = Counter(winner for winner, _ in fights)
    played = Counter(name for fight in fights for name in fight)
    return {name: wins[name] / count for name, count in played.items()}

def test_no_fights():
    assert winrates([]) == {}

def test_loser_is_counted():
    assert winrates([("танк", "маг")]) == {"танк": 1.0, "маг": 0.0}

@pytest.mark.parametrize("wins, expected", [(0, 0.0), (1, 0.5), (2, 1.0)])
def test_two_fights(wins, expected):
    fights = [("танк", "маг")] * wins + [("маг", "танк")] * (2 - wins)
    assert winrates(fights)["танк"] == pytest.approx(expected)
```

```text output
.....                                                                    [100%]
5 passed
```

```quiz py-q-924
Почему дроби сравнивают через `pytest.approx`?
- [x] Дроби в компьютере чуть неточны, и `==` может подвести
- [ ] Так короче
- [ ] `==` не работает с числами
> Помнишь `0.1 + 0.2`? Вот поэтому.
```

## Найди ошибку

```python run crash
def winrate(wins, total):
    return wins / total

print(winrate(0, 0))
```

Без боёв доля не определена. Проверь `total` до деления.

```work
Проект, который можно показать
Одна команда для запуска, пример входа и выхода, десять тестов и короткий `README` с картинкой. Это уже портфолио. На встрече спросят не «какие библиотеки», а «почему так». Готовь один ответ, где ты передумал.
```

## План, прежде чем писать

```order
Расставь работу над инструментом по порядку.
1. Спросить, на какой вопрос он отвечает
2. Записать пример входа и желаемого ответа
3. Написать расчёт и тесты к нему
4. Добавить чтение файла и команду
5. Показать человеку и поправить
> Самое рискованное и важное — в начале. Красивый вывод подождёт.
```

```quiz py-q-925
Дельта просит «отчёт по боям». Какой вопрос задать первым?
- [x] Какое решение ты примешь, глядя на него?
- [ ] Какого цвета?
- [ ] На каком языке писать?
> Ответ «убавлю урон тому, кто побеждает чаще 60%» сразу говорит, что считать.
```

## Честно о малых числах

Два боя, две победы: 100%. Значит ли это, что герой слишком силён?

```python run
def verdict(wins, played, limit=0.6, enough=30):
    if played < enough:
        return "мало боёв"
    share = wins / played
    if share > limit:
        return "слишком силён"
    if share < 1 - limit:
        return "слишком слаб"
    return "в порядке"

for name, wins, played in [("маг", 2, 2), ("танк", 70, 100), ("лучник", 45, 90), ("вор", 10, 40)]:
    print(f"{name}: {wins}/{played}, {verdict(wins, played)}")
```

```text output
маг: 2/2, мало боёв
танк: 70/100, слишком силён
лучник: 45/90, в порядке
вор: 10/40, слишком слаб
```

```quiz py-q-926
Почему пороги — параметры, а не числа внутри?
- [ ] Так требует Python
- [ ] Чтобы было длиннее
- [x] Их подберёт дизайнер, и в тесте удобно задать свои
> И видно, что 60% — это чьё-то решение, а не закон природы.
```

## Команда

Дадим инструменту имя, параметры и коды завершения.

```python run
import argparse
import json
from collections import Counter
from pathlib import Path

def analyze(fights):
    wins = Counter(f["winner"] for f in fights)
    played = Counter(name for f in fights for name in (f["winner"], f["loser"]))
    return {name: (wins[name], count) for name, count in played.items()}

def main(argv):
    parser = argparse.ArgumentParser(prog="balance")
    parser.add_argument("source", type=Path)
    parser.add_argument("--limit", type=float, default=0.6)
    args = parser.parse_args(argv)
    try:
        fights = json.loads(args.source.read_text(encoding="utf-8"))
    except FileNotFoundError:
        print("нет файла", args.source)
        return 2
    strong = []
    for name, (wins, played) in sorted(analyze(fights).items(), key=lambda x: -x[1][0] / x[1][1]):
        share = wins / played
        mark = "!" if share > args.limit else " "
        print(f"{mark} {name:8}{share:>5.0%} из {played}")
        if share > args.limit:
            strong.append(name)
    return 1 if strong else 0

rows = [("танк", "маг")] * 7 + [("маг", "танк")] + [("лучник", "танк")] * 2 + [("маг", "лучник")] * 2
Path("fights.json").write_text(json.dumps([{"winner": w, "loser": l} for w, l in rows]), encoding="utf-8")

print("код", main(["fights.json"]))
print("код", main(["fights.json", "--limit", "0.7"]))
print("код", main(["нет.json"]))
```

```text output
! танк      70% из 10
  лучник    50% из 4
  маг       30% из 10
код 1
  танк      70% из 10
  лучник    50% из 4
  маг       30% из 10
код 0
нет файла нет.json
код 2
```

```quiz py-q-927
Зачем возвращать 1, если герой слишком силён?
- [ ] Это ошибка программы
- [ ] Чтобы удивить
- [x] Проверку можно поставить в сборку: выпуск остановится сам
> Инструмент стал частью конвейера, а не картинкой для глаз.
```

## Что взять из курса

Вспомни, где в этом проекте каждая тема.

```pairs
Соедини часть инструмента с темой курса.
Fight с проверкой полей = dataclass и исключения
победы по именам = Counter и словари
test_no_fights = тесты и границы
--limit 0.7 = argparse
комментарий модели = подставной объект и проверка ответа
> Ни одной новой конструкции. Программы собирают из знакомых деталей.
```

```quiz py-q-928
Что добавить в инструмент следующим?
- [ ] Графический интерфейс
- [x] То, о чём попросит Дельта после первого отчёта
- [ ] Всё, что умеешь
> Инструмент растёт от вопросов, а не от желания дописать.
```

## Отчёт к запуску

Последняя сборка: проверка входа, расчёт, честность о малых числах, слова модели и отдельный список плохих записей.

```python run
import json
from collections import Counter

ENOUGH, LIMIT = 5, 0.6

def load(text):
    good, broken = [], 0
    for row in json.loads(text):
        if isinstance(row, dict) and row.get("winner") and row.get("loser") and row["winner"] != row["loser"]:
            good.append((row["winner"], row["loser"]))
        else:
            broken += 1
    return good, broken

def analyze(fights):
    wins = Counter(winner for winner, _ in fights)
    played = Counter(name for fight in fights for name in fight)
    return {name: {"wins": wins[name], "played": n} for name, n in sorted(played.items())}

def verdict(row):
    if row["played"] < ENOUGH:
        return "мало боёв"
    share = row["wins"] / row["played"]
    return "слишком силён" if share > LIMIT else "слишком слаб" if share < 1 - LIMIT else "в порядке"

def comment(model, stats):
    reply = model("Одним предложением: " + json.dumps(stats, ensure_ascii=False))
    return reply if isinstance(reply, str) and len(reply) < 120 else "без комментария"

rows = [("танк", "маг")] * 6 + [("маг", "танк")] * 2 + [("лучник", "маг")] * 2 + [("маг", "маг")]
data = json.dumps([{"winner": w, "loser": l} for w, l in rows])

fights, broken = load(data)
stats = analyze(fights)
for name, row in stats.items():
    print(f"{name:7} {row['wins']}/{row['played']:<3} {verdict(row)}")
print("плохих записей:", broken)
print("Лада:", comment(lambda prompt: "Танк выигрывает три боя из четырёх, магу тяжело.", stats))
```

```text output
лучник  2/2   мало боёв
маг     2/10  слишком слаб
танк    6/8   слишком силён
плохих записей: 1
Лада: Танк выигрывает три боя из четырёх, магу тяжело.
```

```quiz py-q-929
Кто здесь считает, а кто объясняет?
- [x] Считает код, модель только пересказывает готовые числа
- [ ] Считает модель
- [ ] Оба считают
> Числа проверены тестами. Слова можно и не показывать.
```

Это был путь от `print` до инструмента, которым пользуются другие. Дальше по этой же дороге: веб-серверы на Python и анализ данных.

## Что запомнить

- Чтение, расчёт, отчёт — три части. Правка должна трогать одну.
- Проверяй чужие данные на входе и показывай, что не вошло.
- Не делай выводов по двум боям: говори «мало данных».
- Пороги делай параметрами, результат отдавай и кодом завершения.
- Считает код, модель объясняет.
