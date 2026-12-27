# Свойства

Защити заряд батареи от невозможных значений: пусть свойство проверяет данные до того, как сохранит их.

## Архив Горизонта

Батарея доложила о заряде 500% и выбила предохранитель: кто-то записал число прямо в поле. «Поэтому я и не люблю, когда меняют напрямую», — говорит Кай. На этот раз с ним трудно спорить.

## Поле принимает что угодно

С полем можно записать любое число, даже если такого заряда не бывает:

```csharp run
Battery battery = new Battery();
battery.Charge = 500;

Console.WriteLine(battery.Charge);

class Battery
{
    public int Charge;
}
```

```text output
500
```

## Свойство проверяет новое значение

Снаружи обращение к свойству похоже на поле. Внутри `set` принимает присваиваемое число в слове `value`, проверяет его и сохраняет в закрытое поле:

```csharp run
Battery battery = new Battery();
battery.Charge = 500;

Console.WriteLine(battery.Charge);

class Battery
{
    private int charge;

    public int Charge
    {
        get { return charge; }
        set
        {
            if (value > 100)
            {
                charge = 100;
            }
            else
            {
                charge = value;
            }
        }
    }
}
```

```text output
100
```

`get` отдаёт значение поля, `set` принимает новое. `private` оставляет поле доступным только внутри класса.

```quiz cs-q-115
Внутри `set` свойства `Charge` написали `Charge = value;` вместо `charge = value;`. Что произойдёт?
- [ ] Ничего особенного
- [x] `set` будет вызывать сам себя снова
- [ ] Значение удвоится
> Имя с большой буквы — свойство, поэтому его `set` запускается повторно.
```

## Чтение открыто, запись закрыта

Иногда свойство должен менять только сам объект. Здесь внешняя запись не разрешена; запусти пример и проверь сообщение компилятора:

```csharp run broken
Door door = new Door();
door.OpenCount = 100;

Console.WriteLine(door.OpenCount);

class Door
{
    public int OpenCount { get; private set; }

    public void Open()
    {
        OpenCount++;
    }
}
```

## Что запомнить

- `get` читает свойство, `set` принимает новое значение в `value`.
- Явный `set` может проверить значение до сохранения.
- `private set` оставляет право записи внутри класса.
