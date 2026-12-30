# Внедрение зависимостей: время жизни

Сервис создали один раз на всю программу, а он запомнил первого посетителя. Разберёмся, кто сколько живёт.

## Архив Горизонта

Сервис отчётов навсегда запомнил пользователя первого запроса.

## Три времени жизни

- **Singleton**: один объект на всё приложение.
- **Scoped**: один объект на запрос.
- **Transient**: новый объект при каждом получении.

## Маленький контейнер

```csharp run
using System.Collections.Generic;

var services = new Container();
services.Single("clock", () => new object());
services.Transient("message", () => new object());

Console.WriteLine(ReferenceEquals(services.Get("clock"), services.Get("clock")));
Console.WriteLine(ReferenceEquals(services.Get("message"), services.Get("message")));

class Container
{
    private readonly Dictionary<string, Func<object>> map = new();

    public void Single(string name, Func<object> make)
    {
        var cached = new Lazy<object>(make);
        map[name] = () => cached.Value;
    }

    public void Transient(string name, Func<object> make) => map[name] = make;

    public object Get(string name) => map[name]();
}
```

```text output
True
False
```

Настоящий контейнер `Microsoft.Extensions.DependencyInjection` устроен так же, но умеет подставлять зависимости по конструктору.

```quiz csa-q-561
Сколько объектов Transient получит один класс при двух запросах к контейнеру?
- [x] Два
- [ ] Один
- [ ] Ноль
> Transient создаётся заново.
```

## Захваченная зависимость

Singleton, получивший Scoped-объект, держит первый из них всю жизнь. Контейнер ASP.NET может проверить это при старте: `ValidateScopes` и `ValidateOnBuild`.

```quiz csa-q-562
Почему опасно внедрять Scoped в Singleton?
- [x] Объект одного запроса переживёт запрос
- [ ] Singleton станет медленным
- [ ] Это запрещает компилятор
> Данные первого запроса попадут остальным.
```

```pairs csa-q-563
Соедини объект и время жизни.
контекст базы данных = Scoped: один на запрос
кеш справочников = Singleton: общий и потокобезопасный
лёгкий объект без состояния = Transient
пользователь текущего запроса = Scoped, и никогда внутри Singleton
> Правило короткое: зависимость должна жить не меньше того, кто её держит.
```

## Зависимости явно

Принимай зависимости в конструкторе и не бери их из контейнера внутри методов: так видно, что нужно классу.

## Ограничения

Контейнер не заменяет решения о границах. Слишком много регистраций затрудняет понимание того, кто кого создаёт.

```work
Чужая корзина
Один посетитель увидел корзину другого. Сервис на всё приложение держал данные одного запроса. В разработке .NET ловит такое сам, а в работе проверка выключена. Поэтому сборку контейнера проверяют и тестом, это три строки.
```

## Что запомнить

- Время жизни выбирают по данным.
- Долгий объект не держит короткий.
- Зависимости видны в конструкторе.
