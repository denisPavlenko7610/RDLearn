# Ports and Adapters: ядро без технологий

Правила бронирования не знают, что такое консоль, веб или база. И это лучшее, что можно о них сказать.

## Архив Горизонта

Бронь отсека жила в обработчике консоли. Для веб-экрана правила переписали заново, и через неделю два экрана отвечали по-разному.

## Ядро и порты

Порт — интерфейс, который объявляет ядро. Адаптер — код, который соединяет порт с конкретной технологией. Второе имя подхода — гексагональная архитектура.

```csharp run
using System.Collections.Generic;

var bookings = new MemoryBookings();
var console = new ConsoleAdapter(new BookingService(bookings));
foreach (string command in new[] { "бронь А1 Ори", "бронь А1 Кай", "бронь" })
    console.Handle(command);

interface IBookings
{
    bool IsTaken(string room);
    void Save(string room, string guest);
}

class BookingService(IBookings bookings)
{
    public string Book(string room, string guest)
    {
        if (bookings.IsTaken(room)) return "занято";
        bookings.Save(room, guest);
        return "забронировано";
    }
}

class ConsoleAdapter(BookingService service)
{
    public void Handle(string line)
    {
        string[] parts = line.Split(' ');
        Console.WriteLine(parts.Length == 3
            ? $"{parts[1]}: {service.Book(parts[1], parts[2])}"
            : "формат: бронь ОТСЕК ИМЯ");
    }
}

class MemoryBookings : IBookings
{
    private readonly Dictionary<string, string> rooms = new();
    public bool IsTaken(string room) => rooms.ContainsKey(room);
    public void Save(string room, string guest) => rooms[room] = guest;
}
```

```text output
А1: забронировано
А1: занято
формат: бронь ОТСЕК ИМЯ
```

```diagram
ConsoleAdapter | команда «бронь А1 Ори» | Adapter
WebAdapter | запрос с сайта | Adapter

BookingService | правила брони | Ядро
  Book(room, guest)
IBookings <interface> | порт хранилища | Port
  IsTaken(room)
  Save(room, guest)

SqlBookings | база данных | Adapter
MemoryBookings | для проверок | Adapter
---
ConsoleAdapter -> BookingService: Book
WebAdapter -> BookingService: Book
BookingService -> IBookings
SqlBookings => IBookings
MemoryBookings => IBookings
---
1. ConsoleAdapter > BookingService: Адаптер разобрал строку и вызвал ядро обычным методом.
2. BookingService > IBookings: Ядро проверяет, свободна ли комната, через свой порт.
3. IBookings > MemoryBookings: Кто отвечает, ядру неизвестно: словарь или база.
4. WebAdapter > BookingService: Сайт приходит в то же ядро. Правила не повторяются.
> Ядро ни на кого не ссылается наружу: все стрелки ведут к нему или к его порту.
```

Все стрелки зависимостей смотрят внутрь. Ядро не упоминает ни `Console`, ни базу.

```pairs
Соедини часть и её место.
правило «отсек занят» = ядро
разбор строки «бронь А1 Ори» = входной адаптер
интерфейс IBookings = порт, лежит в ядре
класс, который пишет в базу = выходной адаптер
> Входные адаптеры вызывают ядро, выходные вызывает само ядро через порт.
```

```quiz dp-q-383
В `BookingService` появилась строка `Console.WriteLine("занято")`. Чем это плохо?
- [x] Веб-экран не сможет показать этот ответ, а проверка — прочитать
- [ ] Консоль работает медленно
- [ ] Порты нельзя использовать вместе с консолью
> Ядро возвращает результат, а показывает его адаптер: текстом, страницей или кодом ответа.
```

## Что переводят адаптеры

Адаптер переводит не только данные, но и ошибки. «Занято» в консоли — это строка, в вебе — код 409. Ядро о кодах не знает.

```bug
Какая строка тянет технологию в ядро?
---
interface IBookings
{
    bool IsTaken(string room);
    void Save(string room, string guest);
    SqlConnection Open(); <-
}
> Порт говорит словами предметной области. С `SqlConnection` ядро снова зависит от базы, и хранилище в памяти уже не написать.
```

## Цена

```quiz dp-q-384
Утилита на сто строк читает файл и печатает сумму. Стоит ли строить порты?
- [x] Нет: правил почти нет, а файлов станет втрое больше
- [ ] Да: любой ввод и вывод прячут за порт
- [ ] Да: иначе её нельзя запустить в проверке
> Здесь хватит одного метода, который считает сумму и ничего не печатает. Порты окупаются, когда правил много, а способов входа или хранения больше одного.
```

Чистая архитектура и луковая — родственники этого подхода: слоёв больше, а главное правило то же, зависимости смотрят внутрь.

## Два входа в один сервис

Комната D7 свободна. Сначала забронируй её через веб-обработчик, затем повтори запрос через консоль с тем же хранилищем. Второй вызов должен вернуть «занято».

```compare aspnet
return Results.Ok(service.Book("D7", "Мира"));
=== express
return res.json(service.book("D7", "Мира"));
> В веб-адаптере комнату и гостя обычно читают из запроса. Для сравнения они заданы явно, как в консольном тесте.
=== fastapi
return service.book("D7", "Мира")
> Передай сервис с хранилищем в памяти. Чтобы увидеть конфликт, оба вызова должны работать с одним хранилищем.
=== django
return JsonResponse({"value": service.book("D7", "Мира")})
> Представление упаковывает ответ в JSON. Решение о доступности комнаты остаётся в сервисе.
=== spring
return ResponseEntity.ok(service.book("D7", "Мира"));
> Входной адаптер обращается к сервису. Другой адаптер реализует порт хранения бронирований, который нужен этому сервису.
```

```work
Проверка: запусти без базы
Хорошее ядро собирается и проходит тесты за секунды без базы, сети и движка. В Unity это отдельная сборка с галочкой No Engine References: случайно вызвать `Transform` из правил игры не даст компилятор. Для маленького сервиса с пятью таблицами столько слоёв лишние.
```

## Что запомнить

- Порты объявляет ядро, адаптеры их реализуют или вызывают ядро.
- Зависимости направлены внутрь, к правилам.
- Ядро возвращает результат, а не печатает его.
