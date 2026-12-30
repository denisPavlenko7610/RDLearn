# Адрес, которому можно верить

Человек введёт в поле что угодно: адрес без `https`, пустоту, пароль внутри ссылки. А кто-нибудь однажды введёт адрес твоей собственной базы. Сегодня появится тип, который пропускает только хорошее, и всем остальным частям программы больше не придётся сомневаться.

## Архив Горизонта

Аравинд проверял пропуска на каждом этаже. На четвёртом устал и пропустил человека без пропуска: решил, что его уже проверили на первом. На первом решили, что проверят на четвёртом.

«Одна дверь, — сказал Аравинд. — Один раз. Но как следует».

## Проверить или превратить

Обычно пишут метод `IsValid(string url)`, вызывают его при вводе, а дальше по программе ходит та же строка. Через месяц кто-то читает адрес из файла настроек и забывает вызвать проверку. Компилятор молчит: строка и есть строка.

Другой подход: не проверять, а **превращать**. Метод берёт строку и отдаёт либо объект `SiteAddress`, либо причину отказа. Все остальные части принимают только `SiteAddress`. Получить его в обход двери нельзя: конструктор закрыт. Правило коротко звучит так: **разбирай, а не проверяй** — по-английски parse, don't validate.

```csharp run
Show("https://station.example");
Show("просто текст");

static void Show(string text)
{
    if (Address.TryParse(text, out var address))
        Check(address);
    else
        Console.WriteLine($"не адрес: {text}");
}

// Сюда строка попасть уже не может
static void Check(Address address) => Console.WriteLine($"проверяем {address.Host}");

sealed record Address
{
    public string Host { get; }

    private Address(string host) => Host = host;

    public static bool TryParse(string text, out Address address)
    {
        const string start = "https://";
        address = text.StartsWith(start) && text.Length > start.Length ? new Address(text[start.Length..]) : null!;
        return address is not null;
    }
}
```

```text output
проверяем station.example
не адрес: просто текст
```

Посмотри на сигнатуру `Check(Address address)`. Она сама говорит: сюда приходят только разобранные адреса. Документация, которую проверяет компилятор, не устаревает.

```quiz bk-q-041
В чём главная выгода отдельного типа перед методом `IsValid`?
- [ ] Он быстрее работает
- [x] Забыть проверку нельзя: без неё нет объекта, а без объекта код не соберётся
- [ ] Меньше строк
> Строк как раз больше. Зато целый класс ошибок исчезает из программы навсегда.
```

## Что считать хорошим адресом

Выпишем правила словами до того, как писать условия.

1. Пробелы по краям не считаются. Их приносит копирование.
2. Если схемы нет, подставляем `https://`. Человек пишет `station.example`, и он прав.
3. Разрешены только `http` и `https`. `file://` прочитал бы файл сервера, `ftp://` мы не умеем.
4. Внутри адреса нет имени и пароля: `https://user:pass@site` попал бы в журнал и на страницу состояния.
5. Длина не больше двух тысяч знаков.
6. Адрес ведёт наружу, а не во внутреннюю сеть.

Первые пять правил — про удобство и порядок. Шестое — про безопасность, и о нём отдельный разговор.

```pairs bk-q-042
Что случится, если правило забыть?
Только http и https = сервис прочитает файл с собственного диска
Без пароля внутри = чужой пароль окажется в журнале
Обрезать пробелы = верный адрес не примут, и человек не поймёт почему
Адрес ведёт наружу = чужой заглянет в твою внутреннюю сеть
> Полезная привычка: рядом с каждым правилом держать историю о том, что будет без него.
```

## Когда сервис сам становится взломщиком

Наш Маяк ходит по адресам, которые вводят люди. А живёт он **внутри** твоей сети, где есть база, панель управления, служебные адреса облака. Снаружи они закрыты, но Маяк-то внутри.

Злоумышленник добавляет «сайт» `http://169.254.169.254/latest/meta-data`. В облаках по этому адресу сервер узнаёт о себе всё, иногда и временные ключи. Маяк послушно заходит и показывает ответ. Такая атака называется **SSRF** — server-side request forgery, подделка запроса со стороны сервера. На собеседовании о ней спрашивают у всех, кто хоть раз ходил по чужим ссылкам: загрузка картинки по адресу, предпросмотр страницы, вебхуки.

```diagram
Чужой <actor> | вводит адрес
Маяк <class> | живёт внутри сети | ходит, куда скажут
База и панель <data> | снаружи закрыты | внутри открыты
---
Чужой -> Маяк: «проверь http://10.0.0.5»
Маяк -> База и панель: заходит как свой
> Дверь снаружи крепкая, но мы сами построили окно.
```

Защита — не пускать к внутренним адресам. У них известные диапазоны: `10.x`, `172.16–31.x`, `192.168.x` для частных сетей, `127.x` для самого компьютера, `169.254.x` для служебных нужд. В IPv6 свои: `::1`, `fc00::/7`, `fe80::/10`. Есть и хитрость: IPv4-адрес можно завернуть в IPv6 и написать `::ffff:10.0.0.5`. Поэтому завёрнутый адрес сначала разворачивают.

```csharp file src/Beacon.Core/PublicNetwork.cs
using System.Net;
using System.Net.Sockets;

namespace Beacon.Core;

/// <summary>Tells public addresses from those that belong to our own network, the machine itself or the cloud.</summary>
public static class PublicNetwork
{
    private static readonly IPNetwork[] Closed =
    [
        IPNetwork.Parse("0.0.0.0/8"),
        IPNetwork.Parse("10.0.0.0/8"),
        IPNetwork.Parse("100.64.0.0/10"),
        IPNetwork.Parse("127.0.0.0/8"),
        IPNetwork.Parse("169.254.0.0/16"),
        IPNetwork.Parse("172.16.0.0/12"),
        IPNetwork.Parse("192.0.0.0/24"),
        IPNetwork.Parse("192.168.0.0/16"),
        IPNetwork.Parse("198.18.0.0/15"),
        IPNetwork.Parse("224.0.0.0/3"),
    ];

    /// <summary>In IPv6 the public Internet is 2000::/3; 6to4 and Teredo hide an IPv4 address inside.</summary>
    private static readonly IPNetwork Global = IPNetwork.Parse("2000::/3");

    private static readonly IPNetwork[] Tunnels = [IPNetwork.Parse("2002::/16"), IPNetwork.Parse("2001::/32")];

    public static bool Contains(IPAddress address)
    {
        if (address.IsIPv4MappedToIPv6)
            address = address.MapToIPv4();
        return address.AddressFamily == AddressFamily.InterNetwork
            ? !Closed.Any(network => network.Contains(address))
            : Global.Contains(address) && !Tunnels.Any(network => network.Contains(address));
    }
}
```

Для IPv4 мы перечислили закрытые диапазоны, а для IPv6 поступили наоборот: разрешили только общий интернет. Второй способ надёжнее, ведь новое и неизвестное остаётся за дверью. Для IPv4 так не выйдет: публичные адреса разбросаны кусочками между частными.

```csharp run
using System.Linq;

foreach (var text in new[] { "172.16.0.0", "172.20.1.1", "172.31.9.9", "172.32.0.1" })
{
    string bits = string.Concat(text.Split('.').Select(part => Convert.ToString(int.Parse(part), 2).PadLeft(8, '0')));
    Console.WriteLine($"{bits[..12]} {bits[12..]}  {text}");
}
```

```text output
101011000001 00000000000000000000  172.16.0.0
101011000001 01000000000100000001  172.20.1.1
101011000001 11110000100100001001  172.31.9.9
101011000010 00000000000000000001  172.32.0.1
```

Запись `172.16.0.0/12` означает: первые двенадцать бит обязаны совпасть, остальные любые. У первых трёх адресов начало одинаковое, значит, они внутри диапазона. У `172.32.0.1` отличается один бит, и это уже публичный адрес. Класс `IPNetwork` делает такое сравнение за нас.

```quiz bk-q-043
Проверили имя `site.example` при вводе: оно ведёт на публичный адрес. Можно ли теперь ходить по нему всегда?
- [ ] Да, проверка сделана
- [x] Нет: владелец имени может через минуту направить его на 10.0.0.5
- [ ] Да, если адрес на https
> Это называют DNS rebinding. Поэтому проверка при вводе — лишь первая. Вторую мы поставим в десятом уроке, в сам момент соединения: там уже видно, к какому числу мы подключаемся.
```

## Дверь

Теперь сам тип. Метод `TryParse` следует привычке .NET: `true` и готовый объект или `false` и причина. Исключение здесь не подходит: неверный ввод — обычное дело, а не авария.

```csharp file src/Beacon.Core/SiteAddress.cs
using System.Diagnostics.CodeAnalysis;
using System.Net;

namespace Beacon.Core;

/// <summary>An address that may be checked: http or https, without a password and not from our own network.</summary>
public sealed record SiteAddress
{
    public const int MaxLength = 2000;

    private SiteAddress(Uri uri) => Uri = uri;

    public Uri Uri { get; }

    public override string ToString() => Uri.AbsoluteUri;

    public static bool TryParse(
        string? text,
        [NotNullWhen(true)] out SiteAddress? address,
        [NotNullWhen(false)] out string? problem)
    {
        address = null;
        text = text?.Trim() ?? "";
        if (text != "" && !text.Contains("://"))
            text = "https://" + text;

        problem = FindProblem(text, out var uri);
        if (problem is not null)
            return false;

        address = new SiteAddress(uri!);
        return true;
    }

    private static string? FindProblem(string text, out Uri? uri)
    {
        uri = null;
        if (text == "")
            return "Введите адрес сайта.";
        if (text.Length > MaxLength)
            return $"Адрес длиннее {MaxLength} знаков.";
        if (!Uri.TryCreate(text, UriKind.Absolute, out uri) || uri.Host == "")
            return "Это не похоже на адрес сайта.";
        if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
            return "Можно проверять только http и https.";
        if (uri.UserInfo != "")
            return "Уберите из адреса имя и пароль.";
        if (!LeadsOutside(uri))
            return "Этот адрес ведёт во внутреннюю сеть.";
        return null;
    }

    /// <summary>A name may still lead inside: the second check happens when the connection opens.</summary>
    private static bool LeadsOutside(Uri uri)
    {
        if (IPAddress.TryParse(uri.IdnHost, out var number))
            return PublicNetwork.Contains(number);
        return uri.IdnHost.Contains('.')
            && !uri.IdnHost.EndsWith(".local", StringComparison.OrdinalIgnoreCase)
            && !uri.IdnHost.EndsWith(".internal", StringComparison.OrdinalIgnoreCase);
    }
}
```

Атрибуты `NotNullWhen` говорят компилятору то, что ты и так знаешь: если метод вернул `true`, адрес точно есть. Без них после каждого вызова пришлось бы писать `address!`, а восклицательный знак — это просьба «поверь мне», которую никто не проверит.

Имя без точки, вроде `localhost` или `db`, тоже не пускаем: такие имена бывают только внутри сети. В Docker, кстати, база часто зовётся именно `db`.

Почему `uri.IdnHost`, а не `uri.Host`? Он переводит `станция.рф` в запись латиницей, `xn--...`, и сравнивать проще. Сам `Uri` делает ещё одну полезную работу: `http://2130706433/` он превращает в `127.0.0.1`. Разбирай адреса библиотекой, а не регулярным выражением: у них слишком много способов записать одно и то же.

```order bk-q-044
В каком порядке стоят проверки и почему?
1. Пусто ли поле
2. Не слишком ли длинный текст
3. Разбирается ли он как адрес
4. Та ли схема
5. Нет ли пароля
6. Не ведёт ли внутрь
> От дешёвых и общих к тем, которым нужен разобранный адрес. Человек видит самую понятную из причин.
```

```fill bk-q-045
Какой атрибут убирает лишние проверки на `null` после вызова?
---
public static bool TryParse(string? text,
    [[[NotNullWhen(true)]|[Required]|[MaybeNull]]] out SiteAddress? address)
> `[Required]` проверяет модели при вводе, компилятору он ничего не говорит. `[MaybeNull]` означает обратное.
```

## Тесты как таблица

Правила просятся в таблицу: слева ввод, справа ответ. В xUnit для этого есть `[Theory]`: один тест, много строк данных. Новый хитрый случай из жизни добавляется одной строкой, и он останется с проектом навсегда.

```csharp file tests/Beacon.Tests/SiteAddressTests.cs
using System.Net;
using Beacon.Core;

namespace Beacon.Tests;

public sealed class SiteAddressTests
{
    [Theory]
    [InlineData("https://station.example/board", "https://station.example/board")]
    [InlineData("  station.example ", "https://station.example/")]
    [InlineData("http://93.184.216.34:8080", "http://93.184.216.34:8080/")]
    public void Good_addresses_are_accepted(string text, string expected)
    {
        Assert.True(SiteAddress.TryParse(text, out var address, out _));
        Assert.Equal(expected, address.ToString());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("   ")]
    [InlineData("https://")]
    [InlineData("file:///etc/passwd")]
    [InlineData("ftp://station.example")]
    [InlineData("https://admin:secret@station.example")]
    public void Bad_addresses_are_refused_with_a_reason(string? text)
    {
        Assert.False(SiteAddress.TryParse(text, out _, out var problem));
        Assert.NotEmpty(problem);
    }

    [Theory]
    [InlineData("http://localhost:5432")]
    [InlineData("http://db/admin")]
    [InlineData("http://printer.local")]
    [InlineData("http://127.0.0.1")]
    [InlineData("http://2130706433")]
    [InlineData("http://169.254.169.254/latest/meta-data")]
    [InlineData("http://[::1]")]
    [InlineData("http://[::ffff:10.0.0.5]")]
    public void Our_own_network_is_closed(string text) => Assert.False(SiteAddress.TryParse(text, out _, out _));

    [Theory]
    [InlineData("8.8.8.8", true)]
    [InlineData("172.15.0.1", true)]
    [InlineData("172.16.0.1", false)]
    [InlineData("172.31.255.255", false)]
    [InlineData("172.32.0.1", true)]
    [InlineData("2606:4700:4700::1111", true)]
    [InlineData("fd00::1", false)]
    [InlineData("fe80::1", false)]
    public void Public_numbers_differ_from_private_ones(string number, bool isPublic) =>
        Assert.Equal(isPublic, PublicNetwork.Contains(IPAddress.Parse(number)));
}
```

Посмотри на последнюю таблицу: у диапазона `172.16–31` проверены обе границы, изнутри и снаружи. Ошибаются почти всегда ровно на краю, поэтому четыре строки здесь ценнее сорока случайных.

Строка `http://2130706433` выглядит бессмысленно, но это `127.0.0.1`, записанный одним числом. Такие случаи узнают не из учебника, а из чужих отчётов о взломах. Увидел новый способ — добавь строку.

```bug bk-q-046
Тест зелёный, а дыра на месте. Какая строка проверяет не то?
---
[InlineData("http://10.0.0.5")]
public void Private_is_closed(string text)
{
    var ok = SiteAddress.TryParse(text, out _, out _);
    Assert.NotNull(text);  <-
}
> Проверяют входной текст, а не ответ метода. Хороший способ поймать такое: сломай правило и посмотри, покраснел ли тест.
```

## Сколько проверок нужно

Можно задать вопрос: раз есть вторая проверка при соединении, зачем первая? Первая отвечает человеку сразу и понятными словами. Вторая защищает, когда обошли первую. Такой подход называют **защитой в глубину**: каждый слой считает, что предыдущий могли пройти.

Дальше по проекту слоёв станет больше: сервис будет работать под пользователем базы с узкими правами, контейнер — без доступа к лишнему. Ни один слой не идеален, но пройти все сразу трудно.

```quiz bk-q-047
Собеседующий: «Ваш сервис загружает картинку по ссылке от пользователя. Что может пойти не так?» С чего начать ответ?
- [ ] Картинка может быть некрасивой
- [x] По ссылке может оказаться адрес внутренней сети: проверяю его при вводе и ещё раз при соединении, запрещаю чужие схемы и ограничиваю размер
- [ ] Нужно поставить антивирус
> Назови угрозу, защиту и почему одной проверки мало. Это ответ уровня Middle и выше.
```

## В реальной разработке

```work
Сто миллионов записей через одну ссылку
В 2019 году у крупного американского банка увели данные ста миллионов клиентов. Первым звеном была как раз SSRF: сервер попросили сходить по служебному адресу облака, и он принёс временные ключи. С тех пор облака требуют особый заголовок для таких запросов, но старые настройки ещё встречаются.
> Если твой код ходит по чужим адресам, проверка адреса — часть функции, а не украшение.
```

## Что запомнить

- Разбирай, а не проверяй: превращай строку в тип, который не бывает неправильным.
- Неверный ввод — обычное дело. Возвращай причину, а не бросай исключение.
- Сервис, который ходит по чужим ссылкам, может заглянуть в твою сеть. Это SSRF.
- Имя сегодня ведёт наружу, а завтра внутрь: проверяй и при вводе, и при соединении.
- Разрешать известное надёжнее, чем запрещать известное.
- Таблица случаев в `[Theory]` растёт вместе с опытом, а границы проверяют с двух сторон.
