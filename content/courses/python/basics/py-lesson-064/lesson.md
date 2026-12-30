# Инструменты для игр

Напишем проверки, которые ловят ошибки в данных раньше игроков.

## Архив Горизонта

В таблице предметов два меча получили один идентификатор. Игроки покупали один, а получали другой.

## Дубли идентификаторов

```python run
from collections import Counter

items = [{"id": "sword"}, {"id": "shield"}, {"id": "sword"}]
counts = Counter(item["id"] for item in items)
print(sorted(key for key, n in counts.items() if n > 1))
```

```text output
['sword']
```

`Counter` считает, сколько раз встретилось каждое значение. Повторяющийся идентификатор — ошибка: по нему игра находит предмет.

```pairs
Соедини данные игры с тем, что в них проверять.
список предметов = идентификаторы не повторяются
магазин = все проданные предметы существуют
диалоги = из каждой реплики есть выход
уровни = до финиша можно дойти
> Данных в игре больше, чем кода, и пишут их руками. Поэтому ошибок там тоже больше.
```

Ссылки проверяют множествами: чего не хватает в списке настоящих?

```python run
items = {"sword", "shield", "potion"}
shops = {"порт": ["sword", "potion"], "башня": ["shield", "amulet"]}

for shop, goods in shops.items():
    for missing in sorted(set(goods) - items):
        print(f"{shop}: продаёт {missing}, а такого предмета нет")

sold = {item for goods in shops.values() for item in goods}
print("нигде не купить:", sorted(items - sold) or "всё продаётся")
```

```text output
башня: продаёт amulet, а такого предмета нет
нигде не купить: всё продаётся
```

```quiz py-q-875
Почему опечатку в идентификаторе не заметит сама игра?
- [x] Она сломается, только когда игрок дойдёт до этого места
- [ ] Она её исправит
- [ ] Идентификаторы не важны
> Проверка смотрит все места сразу, а игрок — по одному за вечер.
```

## Правила баланса

```python run
items = [
    {"id": "sword", "price": 100, "damage": 10},
    {"id": "stick", "price": 0, "damage": 50},
]

def problems(item):
    found = []
    if item["price"] <= 0:
        found.append("цена")
    if not 1 <= item["damage"] <= 30:
        found.append("урон")
    return found

for item in items:
    if problems(item):
        print(item["id"], problems(item))
```

```text output
stick ['цена', 'урон']
```

Проверяющий скрипт перечисляет все проблемы сразу, а не останавливается на первой. Его запускают при сборке: ошибка с ненулевым кодом не даёт выпустить сломанные данные.

```quiz py-q-249
Зачем перечислять все проблемы, а не только первую?
- [x] Их можно исправить за один проход
- [ ] Так быстрее считается цена
- [ ] Иначе Python не даст вывести текст
> Каждый повторный запуск — потраченное время.
```

```predict py-q-250
Что напечатает код?
---
from collections import Counter
print(Counter("aab")["a"])
= 2
> Counter хранит число повторов.
```

Правил становится много. Сделай каждое маленькой функцией и собери в список.

```python run
def price_is_positive(item):
    if item["price"] <= 0:
        return f"цена {item['price']}"

def damage_in_range(item):
    if not 1 <= item["damage"] <= 30:
        return f"урон {item['damage']}, а можно от 1 до 30"

def strong_is_expensive(item):
    if item["damage"] > 20 and item["price"] < 200:
        return "сильное оружие слишком дёшево"

RULES = [price_is_positive, damage_in_range, strong_is_expensive]

items = [
    {"id": "sword", "price": 100, "damage": 10},
    {"id": "stick", "price": 0, "damage": 50},
    {"id": "axe", "price": 90, "damage": 25},
]
for item in items:
    for problem in filter(None, (rule(item) for rule in RULES)):
        print(f"{item['id']}: {problem}")
```

```text output
stick: цена 0
stick: урон 50, а можно от 1 до 30
stick: сильное оружие слишком дёшево
axe: сильное оружие слишком дёшево
```

```quiz py-q-876
Как добавить новое правило?
- [ ] Переписать цикл
- [ ] Скопировать программу
- [x] Написать функцию и дописать её в список
> Правило, которое ничего не вернуло, вернуло `None`: значит, всё хорошо.
```

```fill py-q-877
Проверка должна остановить сборку, если нашла ошибки. Что вставить?
---
import sys
problems = ["stick: цена 0"]
for problem in problems:
    print(problem)
sys.exit([[1 if problems else 0|problems|0]])
> Ненулевой код завершения — сигнал остальным программам.
```

## Найди ошибку

```python run
seen = []
ids = ["a", "b", "a"]
for value in ids:
    if value not in seen:
        seen.append(value)
print(len(seen) == len(seen))
```

```text output
True
```

Список сравнивают сам с собой, проверка всегда проходит. Сравнивай длину `seen` с длиной `ids`.

```work
Так Python и живёт в играх
Сама игра на C# или C++, а вокруг неё скрипты на Python: проверить таблицы, сжать картинки, собрать отчёт о балансе. Запускаются они при каждой заливке. Blender, Maya и Unreal тоже понимают Python внутри.
```

## Бой тысячу раз

Баланс не виден глазами. Посмотрим, кто побеждает, если бой повторить тысячу раз.

```python run
import random

class Fighter:
    def __init__(self, name, health, damage, dodge=0.0):
        self.name = name
        self.health = health
        self.damage = damage
        self.dodge = dodge

def fight(a, b, rng):
    health = {a.name: a.health, b.name: b.health}
    attacker, target = (a, b) if rng.random() < 0.5 else (b, a)
    while True:
        if rng.random() >= target.dodge:
            health[target.name] -= attacker.damage
        if health[target.name] <= 0:
            return attacker.name
        attacker, target = target, attacker

rng = random.Random(7)
tank = Fighter("танк", 120, 10)
archer = Fighter("лучник", 70, 14, dodge=0.25)

wins = sum(fight(tank, archer, rng) == "танк" for _ in range(1000))
print(f"танк побеждает в {wins / 10:.0f}% боёв")
```

```text output
танк побеждает в 50% боёв
```

```quiz py-q-878
Почему у генератора случайных чисел постоянное начало `Random(7)`?
- [x] Чтобы изменение в балансе не путать со случайностью
- [ ] Чтобы танк побеждал
- [ ] Так быстрее
> Поменял урон — и видишь эффект именно от урона.
```

```quiz py-q-879
Сколько боёв хватит, чтобы заметить перевес в один процент?
- [ ] Десять
- [ ] Сто
- [x] Тысячи мало, нужны десятки тысяч
> При тысяче боёв ответ сам гуляет на пару процентов.
```

## Сколько ждать меча

Шанс выпадения 5%. Кажется, что за двадцать попыток меч точно выпадет.

```python run
chance = 0.05
for tries in (1, 14, 20, 60, 90):
    lucky = 1 - (1 - chance) ** tries
    print(f"{tries:>3} попыток: меч есть у {lucky:.0%} игроков")
```

```text output
  1 попыток: меч есть у 5% игроков
 14 попыток: меч есть у 51% игроков
 20 попыток: меч есть у 64% игроков
 60 попыток: меч есть у 95% игроков
 90 попыток: меч есть у 99% игроков
```

```quiz py-q-880
Что значит последняя строка для игроков?
- [ ] Шанс вырос
- [x] Один из ста не получит меч и за девяносто попыток
- [ ] Все получат
> Поэтому во многих играх есть «гарантия»: после стольких-то неудач меч выпадает точно.
```

```predict py-q-881
Что выведет программа?
---
def with_pity(rolls, limit):
    since = 0
    drops = 0
    for roll in rolls:
        since += 1
        if roll < 0.05 or since == limit:
            drops += 1
            since = 0
    return drops

print(with_pity([0.9] * 10, 5))
= 2
> Не повезло ни разу, но каждую пятую попытку сработала гарантия.
```

## Можно ли пройти уровень

Карта — это текст. Проверим, что от входа до выхода есть путь: пройдём по всем соседям.

```python run
from collections import deque

def reachable(level):
    grid = level.split()
    cells = {ch: (r, c) for r, row in enumerate(grid) for c, ch in enumerate(row)}
    queue, seen = deque([cells["S"]]), {cells["S"]}
    while queue:
        r, c = queue.popleft()
        if (r, c) == cells["F"]:
            return True
        for nr, nc in [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]:
            inside = 0 <= nr < len(grid) and 0 <= nc < len(grid[0])
            if inside and grid[nr][nc] != "#" and (nr, nc) not in seen:
                seen.add((nr, nc))
                queue.append((nr, nc))
    return False

print(reachable("S.# ..# #.F"))
print(reachable("S.# ##. ..F"))
```

```text output
True
False
```

```quiz py-q-882
Что это за алгоритм?
- [x] Поиск в ширину: сначала ближние клетки, потом дальние
- [ ] Сортировка
- [ ] Случайный обход
> Он есть в курсе алгоритмов, с картинкой по шагам.
```

## Проверка перед выпуском

Соберём всё в один скрипт, который останавливает сборку.

```python run
import json
from collections import Counter

DATA = json.loads("""
{
  "items": [
    {"id": "sword", "price": 100, "damage": 10},
    {"id": "sword", "price": 300, "damage": 22},
    {"id": "stick", "price": 0, "damage": 5}
  ],
  "shops": {"порт": ["sword", "bow"]}
}
""")

def duplicates(data):
    counts = Counter(item["id"] for item in data["items"])
    return [f"предмет {name} описан {n} раза" for name, n in counts.items() if n > 1]

def bad_prices(data):
    return [f"{i['id']}: цена {i['price']}" for i in data["items"] if i["price"] <= 0]

def broken_links(data):
    known = {item["id"] for item in data["items"]}
    return [f"{shop}: нет предмета {name}" for shop, goods in data["shops"].items()
            for name in goods if name not in known]

def main(data):
    problems = [p for check in (duplicates, bad_prices, broken_links) for p in check(data)]
    for problem in problems:
        print("✗", problem)
    print("можно выпускать" if not problems else f"найдено {len(problems)}, выпуск остановлен")
    return 1 if problems else 0

print("код", main(DATA))
```

```text output
✗ предмет sword описан 2 раза
✗ stick: цена 0
✗ порт: нет предмета bow
найдено 3, выпуск остановлен
код 1
```

```quiz py-q-883
Почему проверка собирает все ошибки, а не останавливается на первой?
- [ ] Иначе нельзя
- [x] Дизайнер исправит их за один раз
- [ ] Так быстрее работает
> Чинить по одной и запускать заново — десять кругов вместо одного.
```

## Что запомнить

- Данные игры проверяй так же, как код: повторы, ссылки, границы.
- Каждое правило — маленькая функция в общем списке.
- Показывай все ошибки сразу и возвращай ненулевой код.
- Баланс считай на тысячах боёв с постоянным началом случайных чисел.
- 5% — это не «раз в двадцать попыток наверняка».
