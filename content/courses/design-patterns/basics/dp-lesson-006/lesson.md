# DIP: зависеть от абстракций

Ты научишься отделять правило от деталей хранения.

## Архив Горизонта

Проверить оформление заказа было нельзя без настоящего диска: сервис сам создавал файловое хранилище.

## Сервис создаёт инфраструктуру

```csharp run
var service = new OrderService();
service.Place("A-1");

class FileStore
{
    public void Save(string id) => Console.WriteLine($"файл: {id}");
}

class OrderService
{
    private readonly FileStore store = new();
    public void Place(string id) => store.Save(id);
}
```

```text output
файл: A-1
```

`OrderService` нельзя проверить без `FileStore`, а смена хранилища требует правки сервиса.

## Развернуть зависимость

Правило объявляет, что ему нужно, а деталь это реализует.

```csharp run
using System.Collections.Generic;

var memory = new MemoryStore();
var service = new OrderService(memory);
service.Place("A-1");
service.Place("A-2");
Console.WriteLine(string.Join(", ", memory.Saved));

interface IOrderStore
{
    void Save(string id);
}

class MemoryStore : IOrderStore
{
    public List<string> Saved { get; } = new();
    public void Save(string id) => Saved.Add(id);
}

class OrderService(IOrderStore store)
{
    public void Place(string id) => store.Save(id);
}
```

```text output
A-1, A-2
```

Зависимости по-прежнему есть, но смотрят на интерфейс, которым владеет правило.

```text
OrderService → IOrderStore ← FileStore, MemoryStore
Program создаёт хранилище и передаёт его сервису
```

```quiz dp-q-061
Что разворачивает принцип инверсии зависимостей?
- [x] Детали зависят от абстракции правила
- [ ] Правило создаёт все детали само
- [ ] Классы меняются местами в файле
> Сервис говорит, что ему нужно.
```

## Компромисс

Интерфейс с единственной реализацией, которую никогда не подменят, только добавляет шаг при чтении. Выделяют его, когда нужны тесты или вторая реализация.

```quiz dp-q-062
Где создают конкретное хранилище?
- [x] В точке сборки программы
- [ ] Внутри сервиса заказов
- [ ] В интерфейсе
> Тогда сервис не знает о файлах.
```

## Что запомнить

- Правило не создаёт инфраструктуру.
- Интерфейс принадлежит тому, кто им пользуется.
- Собирают объекты в одном месте.
