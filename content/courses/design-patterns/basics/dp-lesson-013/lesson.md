# Singleton: один на всех

Самый известный паттерн и самый частый повод для спора на собеседовании. Разберём, как его написать и почему им пользуются всё реже.

## Архив Горизонта

Проверки проходили по одной и падали вместе. Все писали в один глобальный журнал, и каждая находила в нём чужие записи.

## Единственный экземпляр

Singleton гарантирует, что объект класса один, и даёт к нему общий доступ.

```csharp run
Log.Instance.Write("шлюз открыт");
Log.Instance.Write("шлюз закрыт");
Console.WriteLine(Log.Instance.Count);
Console.WriteLine(ReferenceEquals(Log.Instance, Log.Instance));

sealed class Log
{
    private static readonly Lazy<Log> instance = new(() => new Log());
    public static Log Instance => instance.Value;

    private Log() { }

    public int Count { get; private set; }
    public void Write(string text) => Count++;
}
```

```text output
2
True
```

Закрытый конструктор не даёт создать второй объект снаружи. `Lazy<T>` создаёт значение при первом обращении и по умолчанию безопасен для потоков: сколько бы их ни пришло одновременно, создание выполнится один раз.

```bug
Два потока получили разные экземпляры. Какая строка это позволяет?
---
sealed class Log
{
    private static Log? instance;
    public static Log Instance
    {
        get
        {
            if (instance == null) <-
                instance = new Log();
            return instance;
        }
    }
    private Log() { }
}
> Оба потока могут проверить `null` до того, как первый успеет присвоить. Спасает `Lazy<T>`, а если ленивость не нужна — простое `static readonly Log Instance = new();`: статические поля среда инициализирует один раз.
```

## Скрытая зависимость

```csharp run
using System.Collections.Generic;

var gate = new Gate();
gate.Open();
Console.WriteLine(Journal.Instance.Lines.Count);

class Gate
{
    public void Open() => Journal.Instance.Lines.Add("открыт");
}

sealed class Journal
{
    public static readonly Journal Instance = new();
    private Journal() { }
    public List<string> Lines { get; } = new();
}
```

```text output
1
```

По строке `new Gate()` не видно, что шлюз пишет в глобальный журнал. Подменить его в проверке нельзя, а записи остаются и достаются следующей проверке.

## Один экземпляр без глобального доступа

Требование «объект должен быть один» и требование «доступен отовсюду» — разные. Первое обычно законно, второе и создаёт проблемы. Объект создают один раз при сборке программы и передают тем, кому он нужен:

```csharp run
using System.Collections.Generic;

var journal = new Journal();
new Gate(journal).Open();
new Pump(journal).Start();
Console.WriteLine(string.Join(", ", journal.Lines));

class Gate(Journal journal) { public void Open() => journal.Lines.Add("шлюз"); }
class Pump(Journal journal) { public void Start() => journal.Lines.Add("насос"); }
class Journal { public List<string> Lines { get; } = new(); }
```

```text output
шлюз, насос
```

```diagram
Program <actor> | точка сборки

Gate | шлюз
  Open()
Pump | насос
  Start()

Journal | один на всех
  Lines
---
Program -> Gate: new Gate(journal)
Program -> Pump: new Pump(journal)
Gate -> Journal: пишет
Pump -> Journal: пишет
---
1. Program > Gate: Журнал создан один раз наверху. Шлюз получает его через конструктор.
2. Program > Pump: Насос получает тот же самый журнал.
3. Gate > Journal: Шлюз пишет строку. Зависимость видна в его конструкторе.
4. Pump > Journal: Насос пишет туда же. Экземпляр один, а глобального доступа нет.
> Экземпляр один, потому что его создали один раз, а не потому что класс запрещает второй.
```

Экземпляр один, а в проверке каждый раз создают новый.

```quiz dp-q-133
В контейнере зависимостей ASP.NET Core журнал зарегистрировали через `AddSingleton`. Это паттерн Singleton?
- [x] Нет: контейнер хранит один экземпляр, но класс его не навязывает
- [ ] Да: название совпадает, значит, и устройство то же
- [ ] Нет: `AddSingleton` создаёт объект на каждый запрос
> Это время жизни. Класс остаётся обычным, его получают через конструктор и легко подменяют. Для объекта на запрос есть `AddScoped`.
```

```quiz dp-q-134
Когда статический доступ почти не вредит?
- [x] Объект неизменяемый и не хранит состояния, как `StringComparer.Ordinal`
- [ ] Объект копит данные из разных частей программы
- [ ] Объект открывает соединение с базой
> Вредит не единственность, а общее изменяемое состояние, о котором не говорит ни один конструктор.
```

```compare unity
public static AudioPlayer Instance { get; private set; }
=== unreal
GetGameInstance()->GetSubsystem<UAudioPlayer>();
> Движок сам создаёт одну подсистему на игру и сам её убирает.
=== godot
AudioPlayer.play("door")
> Autoload: узел, который загружен всегда и виден по имени.
=== roblox
local AudioPlayer = require(ReplicatedStorage.AudioPlayer)
> Модуль выполняется один раз, дальше все получают ту же таблицу.
```

```work
В одиночку тест зелёный, вместе красный
Так Singleton выдаёт себя чаще всего: первый тест что-то оставил в общем объекте, второй об этом не знал. В Unity к этому добавляется отключённая перезагрузка домена: статические поля переживают остановку игры. Один экземпляр оставляют, а следить за ним поручают контейнеру.
```

## Что запомнить

- Потокобезопасный Singleton — `Lazy<T>` или `static readonly`.
- Глобальное изменяемое состояние скрывает зависимости и связывает проверки.
- Один экземпляр чаще получают сборкой: создать раз и передать.
