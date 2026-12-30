# Stack: отмена действий и разбор выражений

Последним пришёл — первым ушёл. На этом правиле держатся отмена в редакторах, вызовы методов и разбор выражений.

## Архив Горизонта

Иона случайно переименовала весь ряд карточек. Старые названия нигде не записаны. Каталогу нужна кнопка «Отменить».

## Отмена и повтор

```csharp run
using System.Collections.Generic;

string text = "map";
var undo = new Stack<string>();
var redo = new Stack<string>();

Change("map of the city");
Change("lost map");
Undo();
Console.WriteLine(text);
Redo();
Console.WriteLine(text);

void Change(string next)
{
    undo.Push(text);
    redo.Clear();
    text = next;
}

void Undo()
{
    if (undo.Count == 0) return;
    redo.Push(text);
    text = undo.Pop();
}

void Redo()
{
    if (redo.Count == 0) return;
    undo.Push(text);
    text = redo.Pop();
}
```

```text output
map of the city
lost map
```

Два стека: прошлое и отменённое будущее. Новое изменение очищает второй: после правки старое будущее уже не наступит.

```quiz csi-q-035
Что сломается, если в `Change` убрать `redo.Clear()`?
- [ ] Отмена перестанет работать
- [x] «Повтор» после новой правки вернёт текст из другой ветки истории
- [ ] Ничего, строка лишняя
> Повторять можно только то, что отменили последним, пока не появилось новых изменений.
```

## Посчитать без скобок

В записи `3 4 + 2 *` знак стоит после чисел. Числа кладут в стек, знак забирает два верхних и кладёт результат.

```csharp run
using System.Collections.Generic;

var stack = new Stack<int>();
foreach (string token in "3 4 + 2 *".Split(' '))
{
    if (int.TryParse(token, out int number))
    {
        stack.Push(number);
        continue;
    }
    int right = stack.Pop();
    int left = stack.Pop();
    stack.Push(token switch
    {
        "+" => left + right,
        "*" => left * right,
        _ => throw new FormatException(token)
    });
}
Console.WriteLine(stack.Pop());
```

```text output
14
```

Первым из стека выходит правое число. Для сложения это неважно, для вычитания и деления — очень.

```predict csi-q-036
Что выведет программа?
---
using System.Collections.Generic;
var stack = new Stack<int>();
stack.Push(10);
stack.Push(4);
int first = stack.Pop();
int second = stack.Pop();
Console.WriteLine(second - first);
= 6
> Четвёрка вышла первой, поэтому из десяти вычли четыре.
```

```work
Отмена не бесконечна
В редакторе историю ограничивают: последние сто действий, старые выбрасывают. Иначе за рабочий день она займёт больше памяти, чем сам документ. И приятная мелочь: десять быстрых нажатий клавиш складывают в одну отмену, а не в десять.
```

## Что запомнить

- Отмена — стек прошлых состояний, повтор — стек отменённых.
- Новое действие очищает повтор.
- Верх стека — правое число выражения.
