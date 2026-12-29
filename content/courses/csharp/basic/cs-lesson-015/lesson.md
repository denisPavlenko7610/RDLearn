# Свойства

Защити заряд батареи от невозможных значений: пусть свойство проверяет данные до того, как сохранит их.

Свойства помогают проверять данные до сохранения, например удерживать громкость в диапазоне от 0 до 100.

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

```compare csharp
class Sensor { public int Reading { get; private set; } = 12; }
=== python
class Sensor:
    @property
    def reading(self):
        return 12
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== javascript
class Sensor { get reading() { return 12; } }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== typescript
class Sensor { readonly reading = 12; }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== java
class Sensor {
    private int reading = 12;
    public int getReading() { return reading; }
}
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== cpp
class Sensor {
    int reading = 12;
public:
    int getReading() const { return reading; }
};
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== c
struct Sensor { int reading; };
int get_reading(const struct Sensor *sensor) {
    return sensor->reading;
}
> Чтобы скрыть поле от вызывающего кода на C, определение структуры обычно оставляют в файле реализации. В C# можно ограничить запись у самого свойства.
=== php
class Sensor { public private(set) int $reading = 12; }
> PHP 8.4 допускает отдельную видимость записи. В C# она указывается внутри блока свойства.
=== go
type Sensor struct { reading int }
func (s Sensor) Reading() int { return s.reading }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== kotlin
class Sensor {
    var reading = 12
        private set
}
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== swift
class Sensor { private(set) var reading = 12 }
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
=== rust
struct Sensor { reading: i32 }
impl Sensor {
    pub fn reading(&self) -> i32 { self.reading }
}
> В C# свойство читается как `sensor.Reading`. С `private set` менять значение могут методы самого класса.
```

```work
Почти все свойства — однострочные
Полная запись с `get` и `set` нужна, когда есть проверка. Для остального в C# есть короткая: `{ get; set; }`. А если значение задают один раз при создании, пишут `{ get; init; }`, и поменять его потом нельзя.
--- csharp
public string Name { get; init; } = "";
public int Charge { get; private set; }
```

## Что запомнить

- `get` читает свойство, `set` принимает новое значение в `value`.
- Явный `set` может проверить значение до сохранения.
- `private set` оставляет право записи внутри класса.
