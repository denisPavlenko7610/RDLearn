# Interlocked: атомарный счётчик

Ради одного счётчика не обязательно ставить замок. Процессор умеет увеличить число за одно неделимое действие.

## Архив Горизонта

Блокировка на один счётчик тормозила все обработчики.

## Атомарные операции

```csharp run
using System.Threading;

int total = 0;
for (int i = 0; i < 3; i++)
    Interlocked.Increment(ref total);
Interlocked.Add(ref total, 10);
Console.WriteLine(total);
```

```text output
13
```

`Increment`, `Add` и `Exchange` выполняют чтение и запись как одно неделимое действие.

```quiz csa-q-331
Что гарантирует Interlocked.Increment?
- [x] Увеличение без потерянных обновлений
- [ ] Порядок всех операций программы
- [ ] Блокировку всех переменных
> Только одна ячейка, зато атомарно.
```

## CompareExchange

Если новое значение зависит от старого, используют цикл: прочитал, посчитал, записал только если никто не изменил.

```csharp run
using System.Threading;

int max = 3;
Raise(ref max, 9);
Raise(ref max, 5);
Console.WriteLine(max);

static void Raise(ref int target, int value)
{
    int seen = Volatile.Read(ref target);
    while (value > seen)
    {
        int previous = Interlocked.CompareExchange(ref target, value, seen);
        if (previous == seen)
            break;
        seen = previous;
    }
}
```

```text output
9
```

`CompareExchange` записывает новое значение только если там всё ещё ожидаемое, и возвращает то, что было.

```quiz csa-q-332
Что вернёт CompareExchange, если значение уже изменили?
- [x] Текущее значение, без записи
- [ ] Ожидаемое значение
- [ ] Исключение
> Тогда цикл пересчитывает и пробует снова.
```

```pairs csa-q-333
Соедини задачу и инструмент.
посчитать события из многих потоков = Interlocked.Increment
сохранить наибольшее значение = цикл с CompareExchange
изменить остаток и журнал вместе = lock
просто прочитать свежее значение флага = Volatile.Read
> `Interlocked` хорош для одной ячейки. Две связанные ячейки он вместе не изменит.
```

## Ограничения

Атомарность одной ячейки не защищает связь двух. Для инварианта из нескольких значений нужен `lock`.

## Что запомнить

- Счётчик увеличивают `Interlocked`.
- Зависимое обновление делают циклом `CompareExchange`.
- Два поля атомарно так не изменить.
