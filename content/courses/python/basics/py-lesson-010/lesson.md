# Операторы break и continue

Цель — пропустить запись или остановить поиск при совпадении.

## Архив Горизонта

На ленте часть меток смазана. Кай заметил, что среди читаемых одна относится к старой партии.

## Пропуск и выход

```python run
codes = [0, 7, 9, 7]
for code in codes:
    if code == 0:
        continue
    print(code)
    if code == 9:
        break
```

```text output
7
9
```

Список хранит несколько значений в квадратных скобках. for читает их по порядку. continue пропускает остаток текущего прохода, break завершает ближайший цикл. В while обновляй счётчик до continue, если от счётчика зависит остановка.

```quiz py-q-109
Какая команда оставит остальные записи для проверки?
- [x] continue
- [ ] break
- [ ] Обе команды
> continue начинает следующий проход, а break завершает цикл.
```

```compare python
while count > 0:
    count -= 1
    if count == 2:
        break
=== javascript typescript java csharp c cpp
while (count > 0) {
    count -= 1;
    if (count == 2) { break; }
}
> break тоже завершает ближайший цикл.
=== kotlin
while (count > 0) {
    count -= 1
    if (count == 2) break
}
> break завершает ближайший цикл.
=== php
while ($count > 0) {
    $count -= 1;
    if ($count == 2) { break; }
}
> break действует так же, имена пишутся без знака доллара.
=== go
for count > 0 {
    count -= 1
    if count == 2 { break }
}
> Условный цикл Go записывается через for.
=== swift
while count > 0 {
    count -= 1
    if count == 2 { break }
}
> break тоже завершает ближайший цикл.
=== rust
while count > 0 {
    count -= 1;
    if count == 2 { break; }
}
> break тоже завершает ближайший цикл.
```

```fill py-q-110
Выбери пропущенную часть.
---
for code in codes:
    if code == 0:
        [[continue|break]]
    print(code)
> Следующую запись обработает continue.
```

## Найди ошибку

```python run
for code in [0, 7, 9]:
    if code == 0:
        break
    print(code)
print("конец")
```

```text output
конец
```

Нулевая метка должна быть пропущена. Замени выход из цикла на пропуск записи.

```work
Плохое отбрасывают сразу
Приём называют «защитой в начале»: проверил строку, не подошла, `continue`. Дальше идёт код только для хороших, без лесенки отступов. Если `break` нужен из двух циклов сразу, их выносят в функцию и пишут `return`.
```

## Что запомнить

- continue пропускает проход, break завершает ближайший цикл.
