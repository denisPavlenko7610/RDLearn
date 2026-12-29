# Инструменты разработчика

Дадим помощнику читать нужные файлы и предлагать правку, не записывая её.

## Архив Горизонта

Помощник «исправил опечатку» сразу в репозитории, а заодно в ста файлах сборки.

## Какие файлы читать

```python run
files = ["src/pump.py", "src/pump_test.py", "build/pump.py", ".env", "docs/pump.md"]

def selected(path):
    if path == ".env" or path.startswith("build/"):
        return False
    return path.endswith((".py", ".md"))

print([path for path in files if selected(path)])
```

```text output
['src/pump.py', 'src/pump_test.py', 'docs/pump.md']
```

Модели дают только то, что нужно для задачи. Сборочные папки раздувают запрос, а файлы с секретами не отдают вовсе.

```quiz ai-q-258
Что не стоит отправлять модели?
- [x] Файл с паролями и ключами
- [ ] Текст функции с ошибкой
- [ ] Сообщение теста
> Секреты не нужны для правки кода.
```

## Правка как diff

```python run
import difflib

before = ["limit = 5\n", "name = 'depot'\n"]
after = ["limit = 8\n", "name = 'depot'\n"]
diff = difflib.unified_diff(before, after, "config.py", "config.py")
print("".join(diff), end="")
```

```text output
--- config.py
+++ config.py
@@ -1,2 +1,2 @@
-limit = 5
+limit = 8
 name = 'depot'
```

Diff показывает, какие строки убраны (`-`) и добавлены (`+`). Помощник возвращает предложение в таком виде, файл не меняется. Человек читает разницу и применяет сам.

```order ai-q-259
Расставь работу помощника с кодом.
1. выбрать нужные файлы
2. получить предложение изменений
3. показать diff человеку
4. применить после согласия и прогнать тесты
> Запись в файл — только после просмотра.
```

## Найди ошибку

```python run
files = ["app.py", ".env.local", "key.txt"]
print([f for f in files if f != ".env"])
```

```text output
['app.py', '.env.local', 'key.txt']
```

Запрещён только один вариант имени. Перечисли разрешённые расширения, а не запрещённые файлы.

## Что запомнить

- Помощнику дают только нужные файлы.
- Секреты не отправляют.
- Правку показывают как diff и не пишут сами.
