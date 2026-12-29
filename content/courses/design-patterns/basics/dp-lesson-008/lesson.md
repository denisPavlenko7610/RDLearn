# Контракты и инварианты

Ты научишься делать так, чтобы объект не мог оказаться в невозможном состоянии.

## Архив Горизонта

Баланс кредитов стал отрицательным: любой код мог присвоить ему что угодно.

## Открытое поле

```csharp run
var account = new Account { Balance = 50 };
account.Balance -= 80;
Console.WriteLine(account.Balance);

class Account
{
    public int Balance;
}
```

```text output
-30
```

Правило «баланс не меньше нуля» нигде не записано.

## Инвариант внутри объекта

**Инвариант** — то, что верно всегда между вызовами. **Предусловие** — что нужно перед вызовом.

```csharp run
var account = new Account(50);
try
{
    account.Withdraw(80);
}
catch (InvalidOperationException error)
{
    Console.WriteLine(error.Message);
}
Console.WriteLine(account.Balance);

class Account
{
    public int Balance { get; private set; }

    public Account(int start)
    {
        if (start < 0)
            throw new ArgumentOutOfRangeException(nameof(start));
        Balance = start;
    }

    public void Withdraw(int amount)
    {
        if (amount <= 0)
            throw new ArgumentOutOfRangeException(nameof(amount));
        if (amount > Balance)
            throw new InvalidOperationException("Недостаточно средств");
        Balance -= amount;
    }
}
```

```text output
Недостаточно средств
50
```

Неудачная операция не меняет состояние: проверки идут до изменения.

```quiz dp-q-081
Где проверять правило «баланс не меньше нуля»?
- [x] Внутри объекта, который владеет балансом
- [ ] В каждом месте, где читают баланс
- [ ] Только в интерфейсе пользователя
> Тогда его нельзя обойти.
```

```text
Вызывающий → Withdraw(сумма) → проверки → изменение
Баланс меняется только через методы
```

## Компромисс

Исключение подходит для нарушения контракта. Если отказ — обычная ситуация, удобнее `TryWithdraw`, который возвращает `false`.

```quiz dp-q-082
Что должно остаться после неудачной операции?
- [x] Прежнее состояние
- [ ] Частично изменённый баланс
- [ ] Отрицательный баланс с предупреждением
> Сначала проверить, потом менять.
```

## Что запомнить

- Инвариант защищает сам объект.
- Проверки раньше изменений.
- Поле с правилом не делают открытым.
