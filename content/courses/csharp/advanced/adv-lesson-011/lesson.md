# Memory: буфер через await

Участок буфера нужно передать в метод, который подождёт ответа и продолжит. `Span<T>` такого не переживёт, а `Memory<T>` — да.

## Архив Горизонта

Обработчик ждал ответа склада и терял участок буфера: `Span` нельзя было сохранить между шагами.

## Span живёт только здесь и сейчас

`Span<T>` — это `ref struct`: его нельзя положить в поле класса и держать живым через `await`. Для этого есть `Memory<T>`: обычная структура, которая помнит массив, начало и длину.

```csharp run
using System.Threading.Tasks;

int[] readings = { 3, 4, 5, 6 };
Memory<int> window = readings.AsMemory(1, 2);
await Fill(window);
Console.WriteLine(string.Join(",", readings));

static async Task Fill(Memory<int> target)
{
    await Task.CompletedTask;
    target.Span[0] = 40;
}
```

```text output
3,40,5,6
```

Из `Memory<T>` берут `.Span` там, где нужен доступ, уже после `await`. Запись видна в исходном массиве: копии не было.

```quiz csa-q-111
Зачем нужен Memory<T>, если есть Span<T>?
- [x] Его можно хранить и передавать через await
- [ ] Он быстрее копирует данные
- [ ] Он не ссылается на массив
> Span ограничен одним кадром стека.
```

## Кто владеет буфером

```csharp run
var owner = new int[] { 1, 2, 3 };
ReadOnlyMemory<int> view = owner;
owner[0] = 100;
Console.WriteLine(view.Span[0]);
Console.WriteLine(view.Length);
```

```text output
100
3
```

`ReadOnlyMemory<T>` запрещает запись через себя, но не замораживает массив. Если метод сохраняет `Memory`, договорись, когда буфер можно переиспользовать. Иначе чтение увидит чужие данные.

```quiz csa-q-112
Можно ли переиспользовать массив, пока асинхронный метод держит Memory на него?
- [ ] Да, всегда
- [x] Нет, пока метод не закончил работу с ним
- [ ] Только если массив маленький
> Данные общие.
```

```csharp run broken
using System.Threading.Tasks;

int[] readings = { 3, 4 };
await Fill(readings);

static async Task Fill(int[] data)
{
    Span<int> window = data.AsSpan(0, 1);
    await Task.CompletedTask;
    window[0] = 40;
}
```

Компилятор не даёт перенести `Span` через `await`. Прими `Memory<int>` и возьми `.Span` после ожидания, и программа соберётся.

## Ограничения

`Memory<T>` не проверяет, жив ли буфер. Если массив взят из пула и возвращён, старая `Memory` продолжит показывать то, что там окажется. В реальном коде это решают договором и `IMemoryOwner<T>`.

## Что запомнить

- `Memory<T>` можно хранить и передавать через `await`.
- `.Span` берут по месту.
- Владение буфером описывают явно.
