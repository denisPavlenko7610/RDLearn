# Template Method: общий порядок шагов

Импорт всегда идёт одинаково: прочитать, разобрать, проверить, сохранить. Меняется только разбор. Порядок запишем один раз.

## Архив Горизонта

Импорт из CSV проверял записи до сохранения, импорт из JSON — после. Во второй раз в базу попало сорок неверных строк.

## Скелет в базовом классе

```csharp run
using System.Linq;

new CsvImport().Run("5;-1;8");
new SpaceImport().Run("3 4");

abstract class Import
{
    public void Run(string text)
    {
        int[] values = Parse(text);
        int[] valid = values.Where(v => v >= 0).ToArray();
        Console.WriteLine($"{GetType().Name}: сохранено {valid.Length} из {values.Length}");
        Finished();
    }

    protected abstract int[] Parse(string text);
    protected virtual void Finished() { }
}

class CsvImport : Import
{
    protected override int[] Parse(string text) => text.Split(';').Select(int.Parse).ToArray();
}

class SpaceImport : Import
{
    protected override int[] Parse(string text) => text.Split(' ').Select(int.Parse).ToArray();
    protected override void Finished() => Console.WriteLine("архив удалён");
}
```

```text output
CsvImport: сохранено 2 из 3
SpaceImport: сохранено 2 из 2
архив удалён
```

Template Method: базовый класс задаёт порядок, наследники заполняют шаги. `Run` не объявлен `virtual`, поэтому пропустить проверку или поменять шаги местами наследник не может.

```diagram
Import <abstract> | порядок шагов | Abstract Class
  Run(text)
  Parse(text) обязателен
  Finished() по желанию

CsvImport | «5;-1;8»
  Parse(text)
SpaceImport | «3 4»
  Parse(text)
  Finished()
---
CsvImport => Import
SpaceImport => Import
---
1. Import: `Run` всегда один и тот же: разобрать, проверить, сохранить, закончить.
2. Import > CsvImport: Шаг «разобрать» выполняет наследник: он режет строку по `;`.
3. Import: Проверка и сохранение общие, их никто не переписывает.
4. Import > SpaceImport: `Finished` необязателен. `SpaceImport` им пользуется и удаляет архив.
> Порядок задаёт базовый класс, наследники заполняют только пропуски.
```

```pairs
Соедини слово и смысл для метода базового класса.
abstract = наследник обязан написать этот шаг
virtual с пустым телом = хук: можно дополнить, можно не трогать
обычный метод = порядок фиксирован, менять нельзя
> Чем меньше точек расширения, тем проще наследнику не ошибиться.
```

```quiz dp-q-303
Наследнику нужно сохранять данные до проверки. Что это значит?
- [x] Это другой процесс, и этот шаблон ему не подходит
- [ ] Нужно сделать `Run` виртуальным
- [ ] Нужно скрыть `Run` методом с `new`
> Если открыть порядок для изменения, базовый класс перестаёт что-либо гарантировать.
```

## Ловушка конструктора

```predict dp-q-304
Шаг наследника вызвали из конструктора базового класса. Что напечатает программа?
---
new Child();

abstract class Base
{
    protected Base() => Step();
    protected abstract void Step();
}

class Child : Base
{
    private readonly string name;
    public Child() => name = "готов";
    protected override void Step() => Console.WriteLine(name ?? "имени ещё нет");
}
= имени ещё нет
> Сначала выполняется конструктор базового класса, и поле наследника ещё пусто. Поэтому виртуальные методы из конструктора не вызывают.
```

## Наследование или функция

Тот же порядок можно задать без наследования, передав отличающийся шаг функцией:

```csharp run
using System.Linq;

Run("5;-1;8", text => text.Split(';').Select(int.Parse).ToArray());

static void Run(string text, Func<string, int[]> parse)
{
    int[] values = parse(text);
    Console.WriteLine($"верных {values.Count(v => v >= 0)}");
}
```

```text output
верных 2
```

Это уже Strategy. Template Method выбирают, когда шагов несколько и у них общее состояние, а функцию — когда отличается один. На хуках построены и готовые каркасы: в Unity ты заполняешь `Start` и `Update`, а порядок вызова определяет движок.

```compare unity
protected override void OnUpdate() => Move();
=== unreal
void AGuard::BeginPlay() { Super::BeginPlay(); Patrol(); }
> Забыли `Super::`, и часть общей работы не случится.
=== godot
func _ready(): super(); patrol()
> Без `super()` метод предка не выполнится, и предупреждения не будет.
=== roblox
function Guard:Start() Unit.Start(self); self:Patrol() end
> Базовый метод вызывают по имени и передают себя.
```

```work
Забытый base
Половина ошибок с наследованием звучит так: переопределил метод и не вызвал `base`. Хороший скелет не требует об этом помнить. Общий метод делают обычным, а наследнику оставляют отдельный пустой крючок `OnUpdate`. Забыть вызвать то, чего не просят вызывать, невозможно.
```

## Что запомнить

- Порядок шагов живёт в невиртуальном методе базового класса.
- Обязательные шаги — `abstract`, необязательные — пустые `virtual`.
- Один отличающийся шаг проще передать функцией.
