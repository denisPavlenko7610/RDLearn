# Chain of Responsibility

Ты научишься передавать запрос по цепочке, пока кто-то его не обработает.

## Архив Горизонта

Заявки на ремонт проверяли одним огромным методом, и новое правило всегда вставляли не туда.

## Всё в одном методе

```csharp
if (cost <= 100) return "бригадир";
if (cost <= 1000) return "инженер";
// добавляют ветку — меняют весь метод
```

## Звенья со ссылкой на следующее

```csharp run
var chain = new Foreman(new Engineer(new Captain(null)));
foreach (int cost in new[] { 40, 700, 9000 })
    Console.WriteLine(chain.Handle(cost));

abstract class Approver(Approver? next)
{
    public string Handle(int cost) =>
        CanApprove(cost) ? $"{cost}: {Title}" : next?.Handle(cost) ?? $"{cost}: отказ";

    protected abstract bool CanApprove(int cost);
    protected abstract string Title { get; }
}

class Foreman(Approver? next) : Approver(next)
{
    protected override bool CanApprove(int cost) => cost <= 100;
    protected override string Title => "бригадир";
}

class Engineer(Approver? next) : Approver(next)
{
    protected override bool CanApprove(int cost) => cost <= 1000;
    protected override string Title => "инженер";
}

class Captain(Approver? next) : Approver(next)
{
    protected override bool CanApprove(int cost) => cost <= 5000;
    protected override string Title => "капитан";
}
```

```text output
40: бригадир
700: инженер
9000: отказ
```

Порядок звеньев задают при сборке. Если никто не взял запрос, это тоже нужно явно описать.

```quiz dp-q-211
Что должно быть у цепочки на случай, когда никто не подошёл?
- [x] Явный результат отказа
- [ ] Бесконечный повтор
- [ ] Первое звено по умолчанию всегда
> Иначе запрос просто пропадёт.
```

```text
Запрос → Foreman → Engineer → Captain → отказ
```

## Компромисс

Если правил два и они не меняются, `switch` понятнее. Длинную цепочку труднее отлаживать: не видно, кто ответит.

```quiz dp-q-212
Что определяет порядок проверки?
- [x] То, как звенья соединены при сборке
- [ ] Алфавит имён классов
- [ ] Компилятор
> Порядок — часть настройки.
```

## Что запомнить

- Каждое звено знает только следующее.
- Порядок задают снаружи.
- Конец цепочки описывают явно.
