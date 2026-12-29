# Интеграционный тест: хранилище и очистка

Ты научишься проверять настоящее взаимодействие и убирать за собой.

## Архив Горизонта

Тесты оставляли файлы, и второй запуск читал данные первого.

## Свежее окружение на каждый тест

```csharp
var folder = Directory.CreateTempSubdirectory();
try
{
    var store = new FileStore(folder.FullName);
    store.Save("a", "1");
    Assert.Equal("1", store.Load("a"));
}
finally
{
    folder.Delete(recursive: true);
}
```

Настоящие файлы на сайте недоступны, поэтому этот тест запускают у себя.

```quiz csa-q-451
Зачем тесту отдельная временная папка?
- [x] Чтобы запуски не влияли друг на друга
- [ ] Чтобы тест был длиннее
- [ ] Чтобы не писать проверки
> Чужие данные дают случайные результаты.
```

## Один договор для настоящего и поддельного

```csharp run
using System.Collections.Generic;

Console.WriteLine(Check(new MemoryStore()));

static bool Check(IStore store)
{
    store.Save("a", "1");
    return store.Load("a") == "1" && store.Load("b") is null;
}

interface IStore
{
    void Save(string key, string value);
    string? Load(string key);
}

class MemoryStore : IStore
{
    private readonly Dictionary<string, string> data = new();
    public void Save(string key, string value) => data[key] = value;
    public string? Load(string key) => data.GetValueOrDefault(key);
}
```

```text output
True
```

Один и тот же набор проверок запускают и для поддельного, и для настоящего хранилища. Тогда двойник не разойдётся с реальностью.

```quiz csa-q-452
Что даёт общий набор проверок для обоих хранилищ?
- [x] Уверенность, что подделка ведёт себя как настоящее
- [ ] Ускоряет настоящее хранилище
- [ ] Отменяет интеграционные тесты
> Договор проверяется на обеих реализациях.
```

## Ограничения

Интеграционные тесты медленнее и зависят от окружения. Их немного, и каждый проверяет то, что нельзя заменить.

## Что запомнить

- Изолируйте окружение теста.
- Очищайте в `finally`.
- Договор проверяют на всех реализациях.
