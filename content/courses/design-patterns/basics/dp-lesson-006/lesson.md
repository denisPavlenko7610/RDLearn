# DIP: зависеть от абстракций

Правило «один номер — один заказ» не имеет отношения к дискам. Но проверить его без диска не получается. Исправим это направлением одной стрелки.

## Архив Горизонта

Проверка оформления заказа каждый раз создавала настоящий файл. На станции с диском «только для чтения» не проходила ни одна.

## Сервис выбирает хранилище сам

```csharp run
var service = new OrderService();
service.Place("A-1");

class FileStore
{
    public void Save(string id) => Console.WriteLine($"запись в файл: {id}");
}

class OrderService
{
    private readonly FileStore store = new();
    public void Place(string id) => store.Save(id);
}
```

```text output
запись в файл: A-1
```

Слово `new` внутри сервиса решило всё: другого хранилища у него не будет. Важное правило зависит от технической подробности.

```text
OrderService ──► FileStore
```

## Разворачиваем стрелку

DIP, принцип инверсии зависимостей: и правила, и технические детали зависят от абстракции, а не правила от деталей. Абстракция здесь — интерфейс, и описывает он нужды сервиса, а не возможности файла.

```csharp run
using System.Collections.Generic;
using System.Linq;

var memory = new MemoryStore();
var service = new OrderService(memory);
service.Place("A-1");
service.Place("A-1");
Console.WriteLine($"сохранено: {string.Join(", ", memory.Saved)}");

interface IOrderStore
{
    bool Contains(string id);
    void Save(string id);
}

class OrderService(IOrderStore store)
{
    public void Place(string id)
    {
        if (!store.Contains(id))
            store.Save(id);
    }
}

class MemoryStore : IOrderStore
{
    public List<string> Saved { get; } = new();
    public bool Contains(string id) => Saved.Contains(id);
    public void Save(string id) => Saved.Add(id);
}
```

```text output
сохранено: A-1
```

```diagram
OrderService | правила заказа
  Place(id)
IOrderStore <interface> | что нужно заказам
  Contains(id)
  Save(id)

FileStore | в программе
MemoryStore | в проверке
---
OrderService -> IOrderStore: сохрани
FileStore => IOrderStore
MemoryStore => IOrderStore
---
1. OrderService > IOrderStore: Служба говорит на своём языке: «есть такой?», «сохрани».
2. IOrderStore > FileStore: В программе за договором стоит файл.
3. IOrderStore > MemoryStore: В проверке стоит список в памяти. `OrderService` подмены не замечает.
> Обе стрелки снизу смотрят вверх, на договор: подробности зависят от правил, а не наоборот.
```

Стрелка от хранилища теперь смотрит вверх, к интерфейсу сервиса. Это и есть инверсия: деталь подстраивается под правило.

```quiz dp-q-063
Где должно встретиться `new FileStore()`?
- [x] Там, где программа собирается: в начале, рядом с созданием сервиса
- [ ] Внутри `OrderService`, но в конструкторе
- [ ] Внутри интерфейса `IOrderStore`
> Место, где создают и связывают объекты, называют корнем композиции. Только оно знает конкретные классы.
```

## Три похожих слова

```pairs
Соедини термин и его смысл.
DIP = принцип: правила не зависят от деталей
внедрение зависимостей (DI) = приём: объект получает зависимость снаружи
DI-контейнер = инструмент: сам создаёт и передаёт объекты
> Передать `FileStore` через конструктор — уже внедрение, но ещё не инверсия: сервис по-прежнему зависит от конкретного класса.
```

## Плохая абстракция

```quiz dp-q-064
Какой интерфейс оставит сервис зависимым от файлов?
- [x] `IOrderStore` с методом `OpenFile(string path)`
- [ ] `IOrderStore` с методами `Contains` и `Save`
- [ ] `IOrderStore` с методом `FindById`
> Интерфейс протёк: для базы данных или памяти «открыть файл» не имеет смысла. Имя интерфейса ничего не меняет, важны его методы.
```

Интерфейс с единственной реализацией, которую не подменяют и в проверках, только добавляет переход при чтении. `Math.Max` и `List<T>` через интерфейс не прячут. Изолируют то, что медленно, непредсказуемо или меняется отдельно: диск, сеть, время, случайность.

## Подмена хранилища в тесте

Заказ A7 должен попасть в память. Собери сервис для теста в том же месте, где при запуске приложения выбирается рабочее хранилище.

```compare aspnet
var store = new MemoryStore();
var service = new OrderService(store);
service.Place("A7");
=== express
const store = new MemoryStore();
const service = new OrderService(store);
service.place("A7");
> Передай готовый сервис маршруту. Тест может проверить содержимое store без запуска Express.
=== fastapi
store = MemoryStore()
service = OrderService(store)
service.place("A7")
> Тест создаёт сервис напрямую. В приложении такую сборку можно поместить в функцию зависимости.
=== django
store = MemoryStore()
service = OrderService(store)
service.place("A7")
> Сервису достаточно метода сохранения и проверки наличия заказа. Для такого теста база данных не нужна.
=== spring
var store = new MemoryStore();
var service = new OrderService(store);
service.place("A7");
> Обычный вызов конструктора позволяет проверить сервис без запуска контекста Spring.
```

```work
Интерфейс ради интерфейса
В старых проектах у каждого класса есть пара `IOrderService` и `OrderService`, и вторая реализация так и не появилась. Сейчас интерфейс заводят на границе: база, почта, часы, чужой сервис. Внутри одного модуля обычный класс проще, и переход к определению ведёт сразу в код.
```

## Что запомнить

- Правило и деталь зависят от интерфейса, который нужен правилу.
- Конкретные классы создают в корне композиции.
- Изолируют диск, сеть и время, а не каждый класс.
