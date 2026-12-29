# CQRS: команды отдельно от запросов

Вопрос не должен менять ответ. А чтение и запись часто хотят от данных разного.

## Архив Горизонта

Кнопка «Показать отчёт» заодно помечала записи прочитанными. Второй, кто открыл отчёт, увидел пустую страницу.

## Запрос, который меняет

```csharp run
var inbox = new Inbox();
Console.WriteLine($"новых: {inbox.GetUnread()}");
Console.WriteLine($"новых: {inbox.GetUnread()}");

class Inbox
{
    private int unread = 3;
    public int GetUnread()
    {
        int result = unread;
        unread = 0;
        return result;
    }
}
```

```text output
новых: 3
новых: 0
```

Два одинаковых вопроса — разные ответы. Принцип CQS (command-query separation) говорит: метод либо меняет состояние (команда), либо отвечает на вопрос (запрос), но не то и другое сразу. Запрос можно повторить сколько угодно раз.

```pairs
Команда или запрос? Соедини метод и его роль.
CancelOrder(id) = команда: меняет состояние заказа
FindOrder(id) = запрос: только читает
Stack.Pop() = исключение из правила: и меняет, и возвращает
> `Pop` нарушает принцип осознанно: разделить «взять» и «удалить» без гонки между потоками нельзя.
```

## Две модели

CQRS идёт дальше: для записи и чтения делают разные модели. Записи нужны правила и целостность, чтению — готовые строки для экрана.

```csharp run
using System.Collections.Generic;
using System.Linq;

var shop = new Shop();
shop.Handle(new PlaceOrder(1, "Ори", 300));
shop.Handle(new PlaceOrder(2, "Ори", 200));
shop.Handle(new CancelOrder(1));
Console.WriteLine(string.Join("; ", shop.CustomerTotals()));

record PlaceOrder(int Id, string Customer, int Sum);
record CancelOrder(int Id);
record Order(int Id, string Customer, int Sum) { public bool Cancelled { get; set; } }

class Shop
{
    private readonly Dictionary<int, Order> orders = new();

    public void Handle(PlaceOrder command)
    {
        if (command.Sum <= 0) throw new ArgumentException("сумма должна быть больше нуля");
        orders.Add(command.Id, new Order(command.Id, command.Customer, command.Sum));
    }

    public void Handle(CancelOrder command) => orders[command.Id].Cancelled = true;

    public IEnumerable<string> CustomerTotals() =>
        orders.Values.Where(o => !o.Cancelled)
            .GroupBy(o => o.Customer)
            .Select(g => $"{g.Key}: {g.Sum(o => o.Sum)}");
}
```

```text output
Ори: 200
```

```diagram
PlaceOrder <record> | команда: оформить
CustomerTotals() <actor> | запрос: итоги

Правила записи | проверяют и меняют | Write model
Строки отчёта | только читают | Read model

Данные <data> | заказы
---
PlaceOrder -> Правила записи: Handle
CustomerTotals() -> Строки отчёта
Правила записи -> Данные: пишет
Строки отчёта -> Данные: читает
---
1. PlaceOrder > Правила записи: Команда просит изменить: здесь проверяют сумму и номер.
2. Правила записи > Данные: Верный заказ сохраняется.
3. CustomerTotals() > Строки отчёта: Запрос просит показать. Правила ему не нужны.
4. Строки отчёта > Данные: Отчёт читает и группирует, ничего не меняя.
> Слева меняют и проверяют, справа только читают. Каждую сторону можно менять отдельно.
```

База при этом может быть одна. Разделяют код и модели, а не обязательно хранилища.

```quiz dp-q-363
Обязательны ли для CQRS две базы данных и очередь событий?
- [x] Нет: это отдельные решения, их добавляют, когда чтение и запись не справляются вместе
- [ ] Да: без второй базы запросы будут менять данные
- [ ] Да: иначе это просто CQS
> Вторая база принесёт задержку: сразу после записи чтение покажет старые данные. За это платят только при настоящей нагрузке.
```

## Когда это лишнее

```quiz dp-q-364
Справочник городов: добавить, изменить, показать список. Нужен ли CQRS?
- [x] Нет: чтение и запись используют одни и те же поля
- [ ] Да: в нём есть и чтение, и запись
- [ ] Да: любое веб-приложение строят так
> Две модели одинакового вида удвоят код и ничего не дадут. CQRS помогает там, где отчёты сложны, а правила записи — тоже.
```

## Что запомнить

- Запрос не меняет состояние, его можно повторять.
- CQRS — две модели, а не обязательно две базы.
- Для простых справочников хватает обычного кода.
