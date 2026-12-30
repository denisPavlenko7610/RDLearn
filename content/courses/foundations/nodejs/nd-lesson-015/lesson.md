# База данных рядом с сервером

Файл JSON хорош для трёх записей. Дальше нужны поиск, связи и уверенность, что половина данных не потеряется. В Node.js база уже внутри: модуль **`node:sqlite`**, никакого сервера.

## Архив Горизонта

Марк хранил долги за чай на салфетке. Салфетку постирали. На станции теперь никто никому ничего не должен. Кай считает, что это лучшая стирка в истории.

## Запросы с местами

```javascript run
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE debts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, cups INTEGER NOT NULL)');

const add = db.prepare('INSERT INTO debts (name, cups) VALUES (?, ?)');
console.log(add.run('Кай', 7));
add.run('Рен', 3);

const byName = db.prepare('SELECT id, cups FROM debts WHERE name = ?');
const kai = byName.get('Кай');
console.log(kai.id, kai.cups, byName.get('Мира'));
console.log(db.prepare('SELECT name FROM debts ORDER BY cups').all().map(row => row.name));
```

```text output
{ changes: 1, lastInsertRowid: 1 }
1 7 undefined
[ 'Рен', 'Кай' ]
```

- **`exec`** выполняет готовый текст, **`prepare`** готовит запрос с местами `?`.
- **`run`** меняет данные, **`get`** вернёт одну строку или `undefined`, **`all`** все.
- `:memory:` это база в памяти. Напиши `'tea.db'`, и она будет в файле.

```bug nd-q-151
Гость ввёл имя `' OR 1=1 --` и увидел всех.
---
const name = request.query.name;
const rows = db.prepare(`SELECT * FROM debts WHERE name = '${name}'`).all(); <-
response.json(rows);
> Имя стало частью запроса. Ставь `?` и передавай значение отдельно: `prepare('… WHERE name = ?').all(name)`. Тогда это всегда просто текст.
```

## Всё или ничего

Перевести чашки от одного к другому это два запроса. Если между ними погаснет свет, чашки исчезнут. **Транзакция** склеивает их в один шаг.

```javascript run
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
db.exec("CREATE TABLE cups (name TEXT PRIMARY KEY, n INTEGER CHECK (n >= 0)); INSERT INTO cups VALUES ('Кай', 2), ('Рен', 0)");
const change = db.prepare('UPDATE cups SET n = n + $by WHERE name = $name');

function give(from, to, count) {
    db.exec('BEGIN');
    try {
        change.run({ by: count, name: to });
        change.run({ by: -count, name: from });
        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        console.log('отмена:', error.message);
    }
}

give('Кай', 'Рен', 1);
give('Кай', 'Рен', 5);
console.log(db.prepare('SELECT name, n FROM cups').all().map(row => `${row.name} ${row.n}`));
```

```text output
отмена: CHECK constraint failed: n >= 0
[ 'Кай 1', 'Рен 1' ]
```

```quiz nd-q-152
Второй перевод отменился. Почему у Рена не осталось лишних пяти?
- [ ] База проверила оба запроса заранее
- [x] `ROLLBACK` вернул всё, что было до `BEGIN`
- [ ] Первый запрос не выполнился
> Рену пять уже записали. Но пока нет `COMMIT`, это черновик, и его выбросили.
```

## Когда базе нужен сервер

```pairs nd-q-153
Задача и чем её решать
один сервер, немного записи = SQLite, файл рядом
несколько серверов пишут сразу = PostgreSQL
кэш на минуту = Redis
картинки гостей = хранилище файлов, в базе только адрес
> `node:sqlite` отвечает сразу, без `await`. Удобно, но долгий запрос держит поток. С PostgreSQL всё через `await`.
```

```compare express
db.prepare('SELECT * FROM debts WHERE name = ?').all(name);
=== aspnet
await db.Debts.Where(d => d.Name == name).ToListAsync();
> Entity Framework строит SQL из кода и сам ставит параметры.
=== fastapi
session.scalars(select(Debt).where(Debt.name == name)).all()
> SQLAlchemy тоже отправит значение отдельно от запроса.
=== django
Debt.objects.filter(name=name)
> ORM внутри, запрос уйдёт только при чтении.
=== spring
List<Debt> findByName(String name);
> Spring Data придумает запрос по имени метода.
```

```work
ORM, строитель или чистый SQL
В проектах на Node.js встретишь **Prisma** (схема отдельным файлом, типы сами), **Drizzle** (таблицы на TypeScript, запросы похожи на SQL) и просто `pg`. Все трое безопасны, пока ты не склеиваешь строки. Таблицы меняют **миграциями**: пронумерованные файлы, которые выполняются по порядку и один раз.
```

## Что запомнить

- Значения гостя только через `?` или имена.
- Несколько изменений вместе: `BEGIN`, `COMMIT`, `ROLLBACK`.
- SQLite внутри Node.js, PostgreSQL для нескольких серверов.
