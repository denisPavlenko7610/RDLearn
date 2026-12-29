# Chain of Responsibility: цепочка обработчиков

Заявка проходит несколько проверок, и любая может её остановить. Уберём лестницу из `if` и соберём проверки в цепочку.

## Архив Горизонта

Проверку допуска дописывали полгода. Новое правило поставили первым, и всем без номера заявки система отвечала «неверный возраст».

## Всё в одном методе

```csharp run
Console.WriteLine(Check("", 30));
Console.WriteLine(Check("Ори", 12));
Console.WriteLine(Check("Ори", 30));

static string Check(string name, int age)
{
    if (name == "") return "нет имени";
    if (age < 18) return "мал возраст";
    if (name.Length > 20) return "имя слишком длинное";
    return "допущен";
}
```

```text output
нет имени
мал возраст
допущен
```

Пока проверок три и набор один, это лучший вариант. Цепочка нужна, когда набор и порядок меняются: гостям одни проверки, пилотам другие.

## Звенья цепочки

Каждый обработчик решает: ответить самому или передать следующему.

```csharp run
var chain = new NameCheck(new AgeCheck(null));
foreach (var pass in new[] { new Pass("", 30), new Pass("Ори", 12), new Pass("Ори", 30) })
    Console.WriteLine(chain.Handle(pass) ?? "допущен");

record Pass(string Name, int Age);

abstract class Check(Check? next)
{
    public string? Handle(Pass pass) => Verify(pass) ?? next?.Handle(pass);
    protected abstract string? Verify(Pass pass);
}

class NameCheck(Check? next) : Check(next)
{
    protected override string? Verify(Pass pass) => pass.Name == "" ? "нет имени" : null;
}

class AgeCheck(Check? next) : Check(next)
{
    protected override string? Verify(Pass pass) => pass.Age < 18 ? "мал возраст" : null;
}
```

```text output
нет имени
мал возраст
допущен
```

```text
клиент ──► NameCheck ──► AgeCheck ──► конец цепочки
              │ отказ       │ отказ
              ▼             ▼
```

`Verify` возвращает текст отказа или `null`. Оператор `??` берёт правую часть, только если слева `null`: следующее звено вызывается, лишь когда у текущего нет возражений. Договор «`null` — возражений нет» обязателен для всех звеньев.

```quiz dp-q-213
Звенья поменяли местами: сначала возраст, потом имя. Что увидит заявка без имени и с возрастом 12?
- [x] «мал возраст»: ответит первое звено с возражением
- [ ] «нет имени»: пустое имя важнее
- [ ] Обе причины сразу
> Порядок цепочки — часть поведения. Дешёвые и самые понятные проверки обычно ставят раньше.
```

## Цепочка из функций

Если звену не нужно состояние, хватит списка функций:

```csharp run
using System.Collections.Generic;
using System.Linq;

var checks = new List<Func<string, string?>>
{
    name => name == "" ? "нет имени" : null,
    name => name.Length > 5 ? "длиннее 5" : null,
};
foreach (string name in new[] { "", "Арабелла", "Кай" })
    Console.WriteLine(checks.Select(check => check(name)).FirstOrDefault(error => error != null) ?? "допущен");
```

```text output
нет имени
длиннее 5
допущен
```

LINQ ленив: `FirstOrDefault` прекращает проверки на первом отказе.

```bug
Заявку проверило только первое звено. Какая строка обрывает цепочку?
---
class NameCheck(Check? next) : Check(next)
{
    public override string? Handle(Pass pass)
    {
        if (pass.Name == "") return "нет имени";
        return null; <-
    }
}
> `null` здесь означает «цепочка закончилась, возражений нет», а остальные звенья даже не вызваны. Нужно `return next?.Handle(pass);`. Поэтому передачу дальше лучше держать в базовом классе.
```

## Где это встречается

Конвейер ASP.NET Core устроен похоже: каждый слой либо отвечает на запрос, либо вызывает следующий. В играх так обрабатывают нажатие: сначала окно, потом меню, потом мир.

```quiz dp-q-214
Форме нужно показать все ошибки сразу. Подойдёт ли эта цепочка?
- [x] Нет: она останавливается на первой ошибке, нужен проход по всем проверкам
- [ ] Да: последнее звено соберёт все ошибки
- [ ] Да: порядок звеньев всё решит
> Остановка — суть этого паттерна. Чтобы собрать все ошибки, выполняют все проверки и складывают ответы в список.
```

## Что запомнить

- Звено отвечает само или передаёт дальше.
- Порядок и условие остановки — часть договора.
- Для простых проверок хватает списка функций.
