# Преобразование типов и ввод данных

В настоящих данных попадаются лишние пробелы, пустые поля и буквы вместо чисел. Одна такая строка не должна останавливать всю программу.

## Архив Горизонта

Датчики присылают значения текстом, и один прислал `нет данных`. Скрипт остановился посреди ночи.

## Разделить строку

```python run
line = "12 30"
first, second = line.split()
print(int(first) + int(second))
```

```text output
42
```

`split()` режет строку по пробелам, а запись `first, second = …` раскладывает две части по двум переменным. С клавиатуры строки читает `input()`; в заданиях данные уже лежат в переменной.

## Проверить неверный ввод

```python run
text = "нет"
try:
    value = int(text)
    print(value)
except ValueError:
    print("не число")
```

```text output
не число
```

Если `int` не может разобрать текст, возникает `ValueError`. `try` и `except` перехватывают именно её. Отступ в четыре пробела показывает, что входит в блок.

```quiz py-q-007
Что делает `"a b".split()`?
- [x] Возвращает список из двух строк
- [ ] Возвращает строку без пробела
- [ ] Возвращает число 2
> Строка режется по пробелам.
```

```order py-q-008
Расставь строки так, чтобы неверный текст не ронял программу.
1. try:
2.     number = int(text)
3. except ValueError:
4.     number = 0
> Опасное действие — внутри `try`, запасной вариант — в `except`.
```

```compare python
text = "12"
value = int(text)
print(value + 30)
=== javascript
const text = "12";
const value = Number(text);
console.log(value + 30);
> В Python `int("12")` даёт целое число. При неверном тексте он вызывает `ValueError`. JavaScript `Number` может вернуть `NaN`.
=== typescript
const text: string = "12";
const value: number = Number(text);
console.log(value + 30);
> Объявление типа само по себе не преобразует строку. В Python преобразование целого выполняет `int()`.
=== java
String text = "12";
int value = Integer.parseInt(text);
System.out.println(value + 30);
> В Python используется `int()`. Ошибка разбора вызывает `ValueError`.
=== csharp
string text = "12";
int value = int.Parse(text);
Console.WriteLine(value + 30);
> В Python `int()` выполняет разбор, а неверный текст вызывает `ValueError`.
=== cpp
std::string text = "12";
int value = std::stoi(text);
std::cout << value + 30 << '\n';
> Python `int()` проверяет всю строку. Вызов `std::stoi` без проверки позиции может разобрать начальную часть и оставить хвост.
=== c
const char *text = "12";
long value = strtol(text, NULL, 10);
printf("%ld\n", value + 30);
> Здесь C разбирает заведомо правильное значение. Для ввода пользователя нужно проверить конец разбора и переполнение. Python `int()` сообщает об ошибке формата через `ValueError`.
=== php
$text = "12";
$value = (int)$text;
echo $value + 30, "\n";
> Python `int()` разбирает целочисленный текст и вызывает `ValueError` при неверном формате. Приведение PHP может вернуть число даже для текста с лишними символами.
=== go
text := "12"
value, err := strconv.Atoi(text)
if err != nil { panic(err) }
fmt.Println(value + 30)
> Go возвращает ошибку вторым значением. В Python её перехватывают через `except ValueError`.
=== kotlin
val text = "12"
val value = text.toInt()
println(value + 30)
> В Python пишется `int(text)`. При неверном тексте возникает `ValueError`.
=== swift
let text = "12"
if let value = Int(text) { print(value + 30) }
> Swift возвращает `nil` при неверном тексте. Python `int()` вызывает исключение `ValueError`.
=== rust
let text = "12";
let value = text.parse::<i32>().expect("expected an integer");
println!("{}", value + 30);
> Rust возвращает `Result`, а здесь `expect` рассчитан на известную правильную строку. Python `int()` сообщает о неверном формате через `ValueError`.
```

```work
Файл от человека всегда с сюрпризом
Пробел в конце, запятая вместо точки, «нет данных» вместо числа. Скрипт, который чистит ввод и называет номер плохой строки, живёт годами. Тот, что верит файлу, будит автора ночью.
```

## Что запомнить

- `split()` делит строку на части.
- `int()` бросает `ValueError` на неверном тексте.
- `try`/`except` перехватывает конкретную ошибку.
