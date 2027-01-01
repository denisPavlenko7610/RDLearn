# Окружение сценария

Узнаём, откуда берутся имена вроде `print`, и как их ограничить.

## Архив Горизонта

Сценарий двери неожиданно открыл все шлюзы: ему были доступны все функции станции.

```lua run
local env = {print = print, limit = 5}

local function run(settings)
    settings.print("лимит " .. settings.limit)
end

run(env)
```

```text output
лимит 5
```

Окружение — набор имён, доступных программе. В Lua это таблица. Здесь мы моделируем окружение обычным аргументом. Через settings функция получает только поля таблицы, но глобальные имена остаются доступны.

```quiz lua-q-076
Зачем давать сценарию своё окружение?
- [x] Чтобы он имел доступ только к нужному
- [ ] Чтобы он работал быстрее
- [ ] Без этого print не работает
> Меньше доступа — меньше вреда.
```

## Отсутствующее имя

```lua run
local env = {print = print}
local function run(settings)
    if settings.open_all then
        settings.open_all()
    else
        settings.print("open_all недоступна")
    end
end

run(env)
```

```text output
open_all недоступна
```

Чего в окружении нет, то равно `nil`. Окружение этого курса устроено так же: `os` и `io` сценарию не дают.

```quiz lua-q-077
Что будет, если сценарий вызовет то, чего нет в окружении?
- [x] Ошибка вызова nil
- [ ] Вызов настоящей системной функции
- [ ] Ничего
> Нет имени — нечего вызывать.
```

## Найди ошибку

```lua run
local shared = {count = 0, print = print}

local function script(env)
    env.count = env.count + 1
end

script(shared)
script(shared)
shared.print(shared.count)
```

```text output
2
```

Оба запуска пишут в одно окружение, и состояние копится. Каждому запуску давай новую таблицу.

```pairs lua-q-1543
Соедини решение и его последствие.
передать сценарию всю таблицу хоста = сценарий может открыть любой шлюз
передать новую таблицу с двумя функциями = через таблицу доступны только эти две функции
одно окружение на все запуски = следующий запуск видит следы прошлого
> Окружение собирают заново для каждого запуска и кладут в него как можно меньше.
```

```compare lua
local function run(env) return env.limit end
print(run({limit = 5}))
=== python
def run(env):
    return env["limit"]
print(run({"limit": 5}))
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== javascript
const run = env => env.limit;
console.log(run({limit: 5}));
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== typescript
const run = (env: { limit: number }) => env.limit;
console.log(run({limit: 5}));
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== java
record Env(int limit) {};
java.util.function.ToIntFunction<Env> run = Env::limit;
System.out.println(run.applyAsInt(new Env(5)));
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== csharp
int Run(Dictionary<string, int> env) => env["limit"];
Console.WriteLine(Run(new() { ["limit"] = 5 }));
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== cpp
struct Env { int limit; };
auto run = [](Env env) { return env.limit; };
std::cout << run(Env{5}) << "\n";
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== c
struct Env { int limit; };
int run(struct Env env) { return env.limit; }

int main(void) {
    struct Env settings = {5};
    printf("%d\n", run(settings));
}
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== php
$run = fn($env) => $env["limit"];
echo $run(["limit" => 5]), PHP_EOL;
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== go
type Env struct { limit int }
run := func(env Env) int { return env.limit }
fmt.Println(run(Env{limit: 5}))
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== kotlin
class Env(val limit: Int)
fun execute(env: Env) = env.limit
println(execute(Env(5)))
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== swift
struct Env { let limit: Int }
func run(_ env: Env) -> Int { env.limit }
print(run(Env(limit: 5)))
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
=== rust
struct Env { limit: i32 }
fn run(env: Env) -> i32 { env.limit }
println!("{}", run(Env { limit: 5 }));
> Функция берёт лимит из аргумента. В Lua запись env.limit обращается к полю таблицы и сама по себе не ограничивает доступ к глобальным именам.
```

```work
Дать только нужное
Чужому сценарию передают своё окружение: `load(code, name, "t", env)`. Буква `"t"` запрещает готовый байткод, а в `env` нет ни файлов, ни системы. От бесконечного цикла это не спасёт, тут нужен ещё счётчик шагов.
```

## Что запомнить

- Окружение — таблица доступных имён.
- Дают только нужное.
- Новый запуск — новое окружение.
