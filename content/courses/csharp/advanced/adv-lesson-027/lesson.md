# WhenAll: порядок и частичный успех

Из пяти станций ответили четыре. Сводка по четырём лучше, чем никакой.

## Архив Горизонта

Из пяти станций отвечали четыре, а сводка пропадала целиком.

## Порядок результатов

```csharp run
using System.Threading.Tasks;

var first = new TaskCompletionSource<int>();
var second = new TaskCompletionSource<int>();
var all = Task.WhenAll(first.Task, second.Task);
second.SetResult(2);
first.SetResult(1);
Console.WriteLine(string.Join(",", await all));
```

```text output
1,2
```

Результаты идут в порядке переданных задач, а не в порядке завершения. `TaskCompletionSource` позволяет завершить задачу вручную — так проверяют поведение без задержек.

```quiz csa-q-271
В каком порядке WhenAll возвращает результаты?
- [x] В порядке переданных задач
- [ ] В порядке завершения
- [ ] По возрастанию значений
> Индекс результата равен индексу задачи.
```

## Собрать то, что удалось

```csharp run
using System.Threading.Tasks;

Task<int>[] tasks =
{
    Task.FromResult(10),
    Task.FromException<int>(new InvalidOperationException("нет связи")),
    Task.FromResult(30)
};
try
{
    await Task.WhenAll(tasks);
}
catch (InvalidOperationException)
{
}
foreach (var task in tasks)
    Console.WriteLine(task.IsCompletedSuccessfully ? task.Result : -1);
```

```text output
10
-1
30
```

`WhenAll` дожидается всех, даже когда кто-то упал. Успешные результаты можно прочитать из самих задач. `Result` безопасен только для уже успешно завершённой задачи.

```quiz csa-q-272
Отменяет ли WhenAll остальные задачи, если одна упала?
- [ ] Да
- [x] Нет, он ждёт все
- [ ] Только медленные
> Отменять их нужно самому.
```

```pairs csa-q-273
Соедини вызов и то, что произойдёт при одном сбое из трёх задач.
await Task.WhenAll(tasks) = исключение, но дождались всех
await tasks[0], потом tasks[1] = остановка на первой упавшей, остальные без присмотра
task.IsCompletedSuccessfully после WhenAll = видно, у какой есть результат
> Запускают все задачи до первого `await`: если ждать каждую сразу после запуска, они выполнятся по очереди.
```

## Ограничения

Большая пачка задач может перегрузить внешний сервис. Число одновременных запросов ограничивают, например семафором.

## Что запомнить

- Порядок результатов равен порядку задач.
- Частичный успех читают из задач.
- `WhenAll` ничего не отменяет.
