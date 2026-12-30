# Пути и текстовые файлы

Цель — прочитать и записать учебный файл с явной кодировкой.

## Архив Горизонта

Рен получает два отчёта с одинаковым именем. Один лежит во временной папке проверки, другой — в архиве.

## Записать и прочитать

```python run
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as folder:
    path = Path(folder) / "note.txt"
    path.write_text("связь", encoding="utf-8")
    print(path.read_text(encoding="utf-8"))
```

```text output
связь
```

Path представляет путь. Оператор / добавляет компонент. write_text создаёт или перезаписывает файл, read_text читает его целиком. encoding говорит, как переводить между строкой и байтами. with ограничивает время жизни временной папки: TemporaryDirectory удаляет её после блока. В Pyodide эта папка находится в файловой системе среды исполнения и не является папкой на компьютере ученика.

```quiz py-q-165
Где окажется файл из TemporaryDirectory в браузерной среде?
- [x] Во временной файловой системе Python
- [ ] В системных загрузках
- [ ] В репозитории проекта
> Упражнение работает с виртуальной файловой системой Pyodide.
```

```compare python
text = path.read_text(encoding="utf-8")
=== javascript typescript
const text = await readFile(path, "utf8");
> В Node.js readFile возвращает текст при указании кодировки.
=== java
String text = Files.readString(path, StandardCharsets.UTF_8);
> Files.readString принимает Path и кодировку.
=== csharp
string text = File.ReadAllText(path, System.Text.Encoding.UTF8);
> Метод читает весь файл с выбранной кодировкой.
=== c cpp
FILE *file = fopen(path, "rb");
/* байты читает fread, файл закрывает fclose */
> fopen открывает файл, а чтение и закрытие выполняются отдельно.
=== php
$text = file_get_contents($path);
> file_get_contents возвращает содержимое. Для другой кодировки нужна конвертация.
=== go
data, err := os.ReadFile(path)
> ReadFile возвращает байты и ошибку отдельно.
=== kotlin
val text = path.toFile().readText(Charsets.UTF_8)
> readText читает текст с указанной кодировкой.
=== swift
let text = try String(contentsOf: url, encoding: .utf8)
> String загружает текст из URL файла и может сообщить об ошибке.
=== rust
let text = std::fs::read_to_string(path)?;
> read_to_string читает UTF-8 и сообщает об ошибке через Result.
```

```fill py-q-166
Выбери пропущенную часть.
---
path = Path(folder) / "note.txt"
print(path.[[read_text|mkdir]](encoding="utf-8"))
> Если требуется число кодовых точек, прочитай файл как текст, затем посчитай длину строки.
```

## Найди ошибку

```python run
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as folder:
    path = Path(folder) / "note.txt"
    path.write_text("Я", encoding="utf-8")
    print(len(path.read_bytes()))
```

```text output
2
```

Если требуется число кодовых точек, прочитай файл как текст, затем посчитай длину строки.

```work
Файл, записанный наполовину
Свет погас посреди записи, и настройки пропали. Поэтому пишут рядом, во временный файл, а потом одним движением `replace` ставят на место. Старый файл жив до последней секунды.
```

## Что запомнить

- Упражнение работает с виртуальной файловой системой Pyodide.
