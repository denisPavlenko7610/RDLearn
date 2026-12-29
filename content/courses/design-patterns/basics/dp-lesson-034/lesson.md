# Unit of Work

Ты научишься применять несколько изменений целиком или никак.

## Архив Горизонта

Деньги списали с одного счёта, а на второй зачислить не успели: сбой случился посередине.

## Копить, потом применить

```csharp run
var bank = new Bank(100, 0);
var work = new UnitOfWork(bank);
work.Change(from: -30, to: +30);
Console.WriteLine($"{bank.From} {bank.To}");
work.Commit();
Console.WriteLine($"{bank.From} {bank.To}");

class Bank(int from, int to)
{
    public int From = from;
    public int To = to;
}

class UnitOfWork(Bank bank)
{
    private int fromDelta;
    private int toDelta;

    public void Change(int from, int to)
    {
        fromDelta += from;
        toDelta += to;
    }

    public void Commit()
    {
        if (bank.From + fromDelta < 0)
            throw new InvalidOperationException("мало средств");
        bank.From += fromDelta;
        bank.To += toDelta;
    }
}
```

```text output
100 0
70 30
```

До `Commit` ничего не меняется, а проверка идёт раньше любых правок. Это модель в памяти: настоящие базы дают транзакции, которые переживают и сбой процесса.

```quiz dp-q-341
Что происходит до Commit?
- [x] Изменения только накапливаются
- [ ] Данные уже меняются
- [ ] Всё откатывается
> Применяют разом в конце.
```

```text
Change → Change → Commit (всё или ничего)
```

## Компромисс

`DbContext` в EF Core уже ведёт себя как Unit of Work. Свой слой поверх него нужен редко.

```quiz dp-q-342
Что в EF Core уже играет роль Unit of Work?
- [x] DbContext
- [ ] DbSet
- [ ] Connection string
> Он копит изменения до SaveChanges.
```

## Что запомнить

- Изменения копят и применяют вместе.
- Проверки раньше записи.
- ORM часто это уже делает.
