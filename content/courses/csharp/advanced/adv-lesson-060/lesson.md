# Итоговый проект: телеметрия станции

Последний урок собирает курс в одну программу: повреждённые строки, отмена посреди работы, сводка и сохранение.

## Архив Горизонта

Станция присылает строки с показаниями, и часть из них повреждена. Нужна сводка, которую можно остановить и сохранить.

## Импорт с проверкой

```csharp run
using System.Collections.Generic;

string[] lines = { "pump=5", "pump=oops", "valve=7" };
var readings = new List<(string Name, int Value)>();
int rejected = 0;
foreach (var line in lines)
{
    var parts = line.Split('=');
    if (parts.Length == 2 && int.TryParse(parts[1], out int value))
        readings.Add((parts[0], value));
    else
        rejected++;
}
Console.WriteLine($"принято {readings.Count}, отклонено {rejected}");
```

```text output
принято 2, отклонено 1
```

## Сводка и отмена

```csharp run
using System.Collections.Generic;
using System.Threading;

var totals = new SortedDictionary<string, int>(StringComparer.Ordinal);
using var source = new CancellationTokenSource();
var readings = new[] { ("pump", 5), ("valve", 7), ("pump", 3) };
int processed = 0;
foreach (var (name, value) in readings)
{
    if (source.Token.IsCancellationRequested)
        break;
    totals[name] = totals.GetValueOrDefault(name) + value;
    if (++processed == 2)
        source.Cancel();
}
foreach (var pair in totals)
    Console.WriteLine($"{pair.Key}={pair.Value}");
```

```text output
pump=5
valve=7
```

Отмена останавливает обработку после двух записей, а накопленное остаётся верным.

```quiz csa-q-601
Что должно быть после отмены обработки?
- [x] Согласованный частичный результат
- [ ] Пустой результат всегда
- [ ] Повреждённые данные
> Каждый шаг целиком меняет сводку.
```

## Сохранить и перечитать

Сводку сохраняют в JSON и читают обратно, чтобы проверить, что ничего не потерялось.

```quiz csa-q-602
Как проверить сохранение?
- [x] Записать, прочитать и сравнить
- [ ] Только посмотреть на файл
- [ ] Запустить один раз
> Round-trip находит потерянные поля.
```

```pairs csa-q-603
Соедини требование проекта и приём из курса.
строка «pump=oops» не роняет программу = Try-метод и счётчик отклонённых
оператор остановил обработку = CancellationToken и целый шаг между проверками
порядок имён одинаков на любой машине = StringComparer.Ordinal
сводка пережила перезапуск = JSON и сравнение после чтения
> Ни одно требование не потребовало нового знания, только верного выбора.
```

```work
Первые вопросы дежурного
Система работает, и начинаются вопросы: сколько записей пришло, сколько отбросили, когда было последнее обновление. Ответы готовят заранее: три числа на экране и тревога, если данных нет дольше десяти минут. Тишина тоже бывает поломкой.
```

## Что запомнить

- Вход проверяют, отклонённое считают.
- Отмена оставляет состояние согласованным.
- Сохранение проверяют чтением.
