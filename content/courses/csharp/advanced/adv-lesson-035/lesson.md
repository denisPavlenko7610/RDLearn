# ConcurrentDictionary: кэш и фабрика

Ты научишься делать кэш для нескольких потоков и не удивляться лишним вызовам фабрики.

## Архив Горизонта

Дорогую калибровку запускали дважды, хотя кэш был «потокобезопасный».

## Получить или добавить

```csharp run
using System.Collections.Concurrent;

var cache = new ConcurrentDictionary<int, string>();
int calls = 0;
string Load(int id)
{
    calls++;
    return $"прибор {id}";
}
Console.WriteLine(cache.GetOrAdd(1, Load));
Console.WriteLine(cache.GetOrAdd(1, Load));
Console.WriteLine(calls);
```

```text output
прибор 1
прибор 1
1
```

Если ключ уже есть, фабрика не вызывается. Отдельные операции словаря безопасны для нескольких потоков.

```quiz csa-q-351
Когда вызывается фабрика GetOrAdd?
- [x] Когда ключа ещё нет
- [ ] При каждом вызове
- [ ] Никогда
> Есть ключ — вернётся старое значение.
```

## Фабрика может вызваться несколько раз

Если два потока одновременно не нашли ключ, оба вызовут фабрику, а запишется только один результат. Гарантию «ровно один раз» даёт `Lazy<T>` в значении.

```csharp run
using System.Collections.Concurrent;

var cache = new ConcurrentDictionary<int, Lazy<string>>();
int calls = 0;
var first = cache.GetOrAdd(1, _ => new Lazy<string>(() => { calls++; return "данные"; }));
var second = cache.GetOrAdd(1, _ => new Lazy<string>(() => { calls++; return "другие"; }));
Console.WriteLine(first.Value);
Console.WriteLine(second.Value);
Console.WriteLine(calls);
```

```text output
данные
данные
1
```

Создание `Lazy` дешёвое, а дорогая работа выполняется один раз при первом обращении к `Value`.

```quiz csa-q-352
Зачем класть в словарь Lazy<T>?
- [x] Чтобы дорогая работа выполнилась один раз
- [ ] Чтобы ускорить поиск по ключу
- [ ] Чтобы значения нельзя было читать
> Лишним может оказаться только пустой Lazy.
```

## Ограничения

Несколько операций подряд не атомарны: «проверить, потом добавить» остаётся гонкой. Для этого есть `AddOrUpdate` и `GetOrAdd`. Словарь не ограничивает свой размер сам.

## Что запомнить

- `GetOrAdd` не вызывает фабрику, если ключ есть.
- Одновременные вызовы фабрики возможны.
- `Lazy<T>` гарантирует один расчёт.
