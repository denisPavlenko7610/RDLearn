# DTO: что показать, что принять

Внутри программы у пассажира двадцать полей: телефон, долг, пометка «спорит с турникетом». Наружу нужны два. Отдать класс как есть значит однажды показать лишнее.

## Архив Горизонта

Кай повесил у входа список жителей с телефонами, долгами и пометками. К полудню все спорили уже не с турникетом, а с Каем. Аравинд снял лист и повесил другой: имя и палуба.

## Отдельный тип наружу

Тип, который описывает данные для передачи, называют **DTO**, Data Transfer Object.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

Resident[] residents = [new(1, "Кай", 3, "555-01", 120), new(2, "Иона", 1, "555-02", 0)];

app.MapGet("/raw", () => residents[0]);
app.MapGet("/residents", () => residents.Select(r => new ResidentDto(r.Id, r.Name, r.Deck)));

app.Run();

record Resident(int Id, string Name, int Deck, string Phone, int Debt);
record ResidentDto(int Id, string Name, int Deck);
---
GET /raw
GET /residents
```

```text output
GET /raw
200 OK
{"id":1,"name":"Кай","deck":3,"phone":"555-01","debt":120}

GET /residents
200 OK
[{"id":1,"name":"Кай","deck":3},{"id":2,"name":"Иона","deck":1}]
```

Первый адрес выдал телефон и долг всем желающим. Второй отдаёт только то, что **названо** в `ResidentDto`. Добавят во внутренний класс поле «адрес», наружу оно само не выйдет.

```quiz asp-q-121
В класс `User` добавили поле `PasswordHash`. Адрес отдаёт `UserDto`. Что изменится в ответах?
- [x] Ничего: в `UserDto` этого поля нет
- [ ] В ответах появится `passwordHash`
- [ ] Сервер не запустится
> Ради этого DTO и заводят: внутренности меняются, ответ остаётся прежним.
```

## Отдельный тип внутрь

С входом опаснее. Если принять внутренний класс, приложение сможет прислать **лишнее поле**, и оно сохранится.

```aspnet run
var app = WebApplication.CreateBuilder(args).Build();

app.MapPost("/unsafe", (Account account) => account);
app.MapPost("/accounts", (NewAccount input) => new Account { Name = input.Name });

app.Run();

class Account
{
    public string Name { get; set; } = "";
    public bool IsAdmin { get; set; }
}
record NewAccount(string Name);
---
POST /unsafe
{"name": "Хитрец", "isAdmin": true}

POST /accounts
{"name": "Хитрец", "isAdmin": true}
```

```text output
POST /unsafe
200 OK
{"name":"Хитрец","isAdmin":true}

POST /accounts
200 OK
{"name":"Хитрец","isAdmin":false}
```

В первом случае Хитрец сам назначил себя начальником. Приём называется **overposting**. Во втором лишнее поле просто некуда положить.

```bug
Клиент меняет своё имя, а иногда у него меняется и баланс. Где дыра?
---
app.MapPut("/me",
    (Wallet input) => <-
        store.Save(input));
record Wallet(string Name, int Balance);
> На вход принимают внутренний `Wallet` вместе с балансом. Нужен отдельный тип только с именем.
```

## Имена в JSON

```aspnet run
using System.Text.Json.Serialization;

var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/ticket", () => new TicketDto("A-7", TicketState.Used, null));

app.Run();

[JsonConverter(typeof(JsonStringEnumConverter<TicketState>))]
enum TicketState { New, Used }

record TicketDto(
    [property: JsonPropertyName("ticket_code")] string Code,
    TicketState State,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Note);
---
GET /ticket
```

```text output
GET /ticket
200 OK
{"ticket_code":"A-7","state":"Used"}
```

Имя поля можно задать явно, перечисление отдать словом, а пустое значение пропустить. Без преобразователя `State` ушёл бы числом 1, и никто бы не понял, что это.

```compare aspnet
app.MapGet("/residents", () => residents.Select(r => new ResidentDto(r.Id, r.Name)));
=== express
app.get('/residents', (req, res) => res.json(residents.map(({ id, name }) => ({ id, name }))));
> То же самое, но у формы ответа есть имя и типы, и опечатку найдёт компилятор.
=== fastapi
@app.get("/residents")
def read() -> list[ResidentPublic]: return residents
> Тип результата сам отрежет лишние поля, собирать DTO руками не нужно.
=== django
class ResidentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resident
        fields = ["id", "name"]
> Serializer делает и форму, и проверку. DTO это только форма, проверка будет в следующем уроке.
=== spring
record ResidentDto(long id, String name) {}
return residents.stream().map(r -> new ResidentDto(r.id(), r.name())).toList();
> Идея и даже слово те же самые.
```

```work
Писать руками или библиотекой
Перекладывать поля руками скучно, и для этого есть библиотеки. Но на ревью всё чаще просят простой метод `ToDto()`: видно, что куда идёт, и переименование поля ловит компилятор, а не пользователь. Библиотеку берут, когда таких пар десятки.
```

## Что запомнить

- Наружу отдают DTO, а не внутренний класс.
- На вход принимают только то, что разрешено менять.
- Имена полей в JSON это часть обещания.
