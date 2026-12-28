# Task.WhenAll и Task.WhenAny

Когда работ много, ждать каждую отдельной строкой неудобно. Два метода отвечают на два вопроса: «когда готовы все?» и «кто первый?».

## Архив Горизонта

Каждый час Кай опрашивает двадцать станций по одной. Пока отвечает последняя, данные первой успевают устареть.

## Дождаться всех

```csharp run
using System.Linq;
using System.Threading.Tasks;

string[] stations = { "north", "south", "harbor" };
int[] charges = await Task.WhenAll(stations.Select(ReadAsync));

for (int i = 0; i < stations.Length; i++) Console.WriteLine($"{stations[i]}: {charges[i]}");

static async Task<int> ReadAsync(string station)
{
    int length = await Task.FromResult(station.Length);
    return length * 10;
}
```

```text output
north: 50
south: 50
harbor: 60
```

Результаты лежат в порядке запуска, а не в порядке ответов. Массив можно сопоставлять с исходным списком по номеру.

```quiz csi-q-075
Для списка из ста адресов написали `foreach (var a in list) await LoadAsync(a);`. Что получится?
- [ ] Сто одновременных запросов
- [x] Сто запросов по очереди: следующий начнётся после ответа на предыдущий
- [ ] Только один запрос
> Чтобы запустить их вместе, собирают задачи и ждут `Task.WhenAll`. А когда адресов тысячи, одновременные запросы ограничивают.
```

## Кто первый

```csharp run
using System.Threading.Tasks;

var satellite = new TaskCompletionSource<string>();
var cable = new TaskCompletionSource<string>();

Task<Task<string>> race = Task.WhenAny(satellite.Task, cable.Task);
cable.SetResult("by cable");

Task<string> winner = await race;
Console.WriteLine(await winner);
Console.WriteLine(satellite.Task.IsCompleted);
```

```text output
by cable
False
```

`WhenAny` возвращает не значение, а победившую задачу, поэтому `await` нужен дважды. Проигравшая работа не отменяется: она продолжается сама по себе.

```predict csi-q-076
Что выведет программа?
---
using System.Threading.Tasks;
var a = new TaskCompletionSource<int>();
var b = new TaskCompletionSource<int>();
Task<int[]> all = Task.WhenAll(a.Task, b.Task);
b.SetResult(2);
Console.WriteLine(all.IsCompleted);
a.SetResult(1);
Console.WriteLine(string.Join(",", await all));
= False
= 1,2
> Второй ответил раньше, но место в массиве определяет порядок запуска.
```

## Что запомнить

- `WhenAll` ждёт всех и хранит порядок запуска.
- `WhenAny` отдаёт первую завершённую задачу, остальные продолжаются.
- `await` внутри `foreach` запускает работы по очереди.
