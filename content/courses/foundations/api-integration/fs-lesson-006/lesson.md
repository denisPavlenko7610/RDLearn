# Ошибка у своего поля

Страница проверила форму, всё красиво. А сервер отказал: такое имя уже занято. Проверка на странице это **удобство**, проверка на сервере это **закон**. Нужны обе, и человек не должен заметить между ними шов.

## Архив Горизонта

Вера вернула анкету с пометкой «ошибка». Человек исправил адрес. Потом имя. Потом почерк, причёску и отношение к жизни. Ошибка была в дате: 31 февраля.

## Как отвечает ASP.NET Core

Встроенная проверка смотрит на атрибуты и отвечает сама, до твоей функции:

```aspnet run
using System.ComponentModel.DataAnnotations;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddValidation();
var app = builder.Build();

app.MapPost("/api/people", (NewPerson person) =>
    person.Login == "vera"
        ? Results.ValidationProblem(new Dictionary<string, string[]> { ["login"] = ["Такой логин уже есть"] })
        : Results.Created("/api/people/7", person));
app.Run();

public record NewPerson(
    [Required, StringLength(20, MinimumLength = 3, ErrorMessage = "Логин от 3 до 20 букв")] string Login,
    [Range(18, 120, ErrorMessage = "Возраст от 18 до 120")] int Age);
---
POST /api/people
Content-Type: application/json

{"login":"vera","age":30}

POST /api/people
Content-Type: application/json

{"login":"ян","age":7}
```

```text output
POST /api/people
400 Bad Request
Content-Type: application/problem+json
{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"login":["Такой логин уже есть"]}}

POST /api/people
400 Bad Request
{"title":"One or more validation errors occurred.","status":400,"errors":{"Login":["Логин от 3 до 20 букв"],"Age":["Возраст от 18 до 120"]}}
```

Это формат **ProblemDetails**: код `400`, общий заголовок и словарь **`errors`**, где ключ это поле. Имя поля приходит так, как решил сервер, иногда с большой буквы. Приведи его к одному виду один раз.

## Раскладываем по полям

```html run
<form novalidate>
    <label>Логин <input name="login" value="ян" aria-describedby="login-error"></label>
    <p id="login-error" class="error"></p>
    <label>Возраст <input name="age" type="number" value="7" aria-describedby="age-error"></label>
    <p id="age-error" class="error"></p>
    <button>Записать</button>
</form>
<p id="answer" role="status"></p>
<style>
    .error { color: crimson; }
    input[aria-invalid=true] { border: 2px solid crimson; }
</style>

<script type="module">
    const form = document.querySelector('form');

    function showErrors(errors) {
        for (const input of form.querySelectorAll('input')) {
            const found = errors[input.name];
            input.setAttribute('aria-invalid', String(Boolean(found)));
            document.querySelector(`#${input.name}-error`).textContent = found?.join('. ') ?? '';
        }
        form.querySelector('[aria-invalid=true]')?.focus();
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const {login, age} = Object.fromEntries(new FormData(form));
        const response = await fetch('/api/people', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({login, age: Number(age)}),
        });
        const answer = await response.json();
        showErrors(response.status === 400 ? answer.errors : {});
        document.querySelector('#answer').textContent = response.ok ? `Привет, ${login}!` : '';
    });
</script>
<!-- server.js -->
export default async function (request) {
    const {login, age} = await request.json();
    const errors = {};
    if (login.length < 3) errors.login = ['Логин от 3 до 20 букв'];
    if (login === 'vera') errors.login = ['Такой логин уже есть'];
    if (age < 18) errors.age = ['Возраст от 18 до 120'];
    if (Object.keys(errors).length) {
        return Response.json({title: 'Проверь поля', status: 400, errors}, {status: 400});
    }
    return Response.json({login, age}, {status: 201});
}
```

`aria-invalid` и `aria-describedby` нужны тем, кто форму слушает: программа чтения назовёт ошибку вместе с полем. Фокус на первом плохом поле помогает всем.

```quiz fs-q-061
Проверка на странице уже есть. Зачем она на сервере?
- [ ] Для красоты кода
- [x] Запрос можно отправить и без твоей страницы
- [ ] Браузеры проверяют с ошибками
> Любой человек с `curl` обойдёт твою форму за минуту.
```

```pairs fs-q-062
Кто первым заметит беду
поле пустое = страница, сразу, без запроса
логин занят = только сервер, у него база
цена изменилась, пока человек думал = только сервер, в момент заказа
в возрасте буквы = страница и сервер, оба
> Страница ловит всё, что можно узнать без базы.
```

```fill fs-q-063
Общую ошибку, которая не относится ни к одному полю, показывают над кнопкой. Откуда её взять?
---
const problem = await response.json();
summary.textContent = problem.[[title|errors]];
> `title` есть у любого ProblemDetails, а `errors` только у проверки полей.
```

```compare react
const {setError} = useForm();
Object.entries(problem.errors).forEach(([name, list]) => setError(name, {message: list[0]}));
=== angular
Object.entries(problem.errors).forEach(([name, list]) => form.get(name)?.setErrors({server: list[0]}));
> Ошибка сервера встаёт рядом с ошибками самой формы.
=== vue
const errors = ref({});
errors.value = problem.errors;
> В шаблоне у поля: `<p v-if="errors.login">{{ errors.login[0] }}</p>`.
```

```work
Одни правила на две стороны
Правила «от 3 до 20 букв» живут в двух местах и однажды разойдутся. Поэтому из описания OpenAPI создают не только типы, но и схемы проверки для страницы. А тексты ошибок удобно слать кодом, вроде `login_taken`: страница сама покажет его на нужном языке.
```

## Что запомнить

- Проверка на странице это удобство, на сервере закон.
- `ProblemDetails` несёт общий `title` и словарь `errors`.
- Ошибка стоит у поля, а фокус на первой из них.
