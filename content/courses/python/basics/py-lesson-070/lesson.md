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

## Найди ошибку

```python run crash
def winrate(wins, total):
    return wins / total

print(winrate(0, 0))
```

Без боёв доля не определена. Проверь `total` до деления.

## Что запомнить

- Чтение, расчёт и отчёт разделены.
- Тесты покрывают пустые данные.
- Модель объясняет, код считает.
