# Настройки снаружи: переменные окружения

Код один, а мест, где он живёт, несколько: твой ноутбук, тестовый сервер, настоящий. Порт, адрес базы и пароли там разные. Их не пишут в код. Их дают **снаружи**.

## Архив Горизонта

Марк написал код сейфа прямо на сейфе. Чтобы не забыть. Потом сфотографировал сейф для отчёта. Отчёт повесили в столовой. Сейф теперь пустой, но код Марк помнит.

## process.env

```javascript run
console.log(process.env.PORT);

process.env.PORT = 3000;
console.log(process.env.PORT, typeof process.env.PORT);

process.env.DEBUG = false;
console.log(process.env.DEBUG ? 'отладка включена' : 'отладка выключена');
```

```text output
undefined
3000 string
отладка включена
```

В окружении всё **строки**. Непустая строка `'false'` это правда, поэтому отладка включилась.

```bug nd-q-041
Скидка включена всегда, даже с `SALE=false`.
---
const port = Number(process.env.PORT ?? 3000);
const sale = Boolean(process.env.SALE); <-
const name = process.env.NAME ?? 'станция';
> Любая непустая строка это `true`. Сравнивай с текстом: `process.env.SALE === 'true'`.
```

## Файл .env

Дома настройки удобно держать в файле. Он лежит рядом с кодом, но **не попадает в Git**.

```javascript run
import { writeFileSync } from 'node:fs';

writeFileSync('.env', 'PORT=8080\n# пароль для дома\nDB_PASSWORD="чай с мёдом"\n');
process.env.PORT = '9000';

process.loadEnvFile('.env');
console.log(process.env.PORT, process.env.DB_PASSWORD);
```

```text output
9000 чай с мёдом
```

Что уже стоит в окружении, файл не перебивает: сервер важнее. Без кода то же делает `node --env-file=.env app.js`.

```quiz nd-q-042
В проект пришёл новый человек. Откуда он узнает, какие настройки нужны?
- [ ] Положим `.env` с паролями в Git
- [x] В Git лежит `.env.example` с именами и пустыми значениями
- [ ] Сам догадается по ошибкам
> Имена это не секрет, значения секрет. Пароль, который попал в Git, считают украденным и меняют.
```

## Проверь на входе

Если настройки нет, лучше упасть **сразу** и понятно. Иначе программа упадёт ночью и скажет `undefined`.

```javascript run
function readConfig(env) {
    const problems = [];
    const port = Number(env.PORT ?? 3000);
    if (!Number.isInteger(port)) problems.push('PORT должен быть числом');
    if (!env.DATABASE_URL) problems.push('нет DATABASE_URL');
    if (problems.length) throw new Error(problems.join(', '));
    return Object.freeze({ port, databaseUrl: env.DATABASE_URL });
}

console.log(readConfig({ DATABASE_URL: 'postgres://дом' }));
try {
    readConfig({ PORT: 'три' });
} catch (error) {
    console.log('Не запускаюсь:', error.message);
}
```

```text output
{ port: 3000, databaseUrl: 'postgres://дом' }
Не запускаюсь: PORT должен быть числом, нет DATABASE_URL
```

```compare express
const port = Number(process.env.PORT ?? 3000);
=== aspnet
var port = builder.Configuration.GetValue("Port", 3000);
> Собирает сразу всё: `appsettings.json`, окружение, секреты. Числа превращает сам.
=== fastapi
class Settings(BaseSettings):
    port: int = 3000
> Строка сама станет числом, а нехватка настройки остановит запуск.
=== django
DEBUG = os.environ.get("DEBUG") == "1"
> Обычный код в `settings.py`, та же ловушка со строками.
=== spring
@Value("${server.port:3000}") int port;
> Число после двоеточия это запасное значение.
```

```work
Секреты живут в сейфе
На настоящем сервере пароли не лежат в файле. Их хранит отдельная служба: секреты Kubernetes, AWS Secrets Manager, Vault. Программа получает их при запуске, люди не видят вовсе. И ещё одно правило: никогда не печатай весь `process.env` в журнал. Журнал читают многие.
```

## Что запомнить

- Настройки снаружи, код один и тот же.
- В окружении всё строки, `'false'` это правда.
- Проверяй настройки до запуска сервера.
