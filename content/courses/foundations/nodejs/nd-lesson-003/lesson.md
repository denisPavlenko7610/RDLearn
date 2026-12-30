# npm: чужой код в твоём проекте

Не нужно писать свой сервер, свою проверку дат и свой цветной вывод. Всё это лежит в **npm**, огромном складе пакетов. Взять легко. Важно понимать, **что именно** ты взял.

## Архив Горизонта

Сэм заказал на складе «всё для чая». Пришли чайник, чайная роща и трое её жителей. В накладной честно стояло: «чай, любая версия». Жители хорошие. Но они спят на кухне.

## Паспорт проекта

Команда `npm init` создаёт **`package.json`**, а `npm install express` скачивает пакет в `node_modules` и вписывает его сюда.

```json
{
  "name": "horizon-tea",
  "type": "module",
  "scripts": { "dev": "node --watch app.js", "test": "node --test" },
  "dependencies": { "express": "^5.3.0" },
  "devDependencies": { "prettier": "^3.6.0" }
}
```

- **scripts** это короткие имена команд: `npm run dev`, `npm test`.
- **dependencies** нужны серверу всегда, **devDependencies** только тебе при работе.

## Три числа

Версия это три числа: **главная.новое.правка**. Правка чинит, второе число добавляет, а первое может всё сломать.

```javascript run
function fits(range, version) {
    const wanted = range.replace(/^[\^~]/, '').split('.').map(Number);
    const given = version.split('.').map(Number);
    const isNewer = given[0] !== wanted[0] ? given[0] > wanted[0] : given[1] !== wanted[1] ? given[1] > wanted[1] : given[2] >= wanted[2];
    if (range.startsWith('^')) return given[0] === wanted[0] && isNewer;
    if (range.startsWith('~')) return given[0] === wanted[0] && given[1] === wanted[1] && isNewer;
    return version === range;
}

for (const version of ['2.1.0', '2.1.9', '2.7.0', '3.0.0']) {
    console.log(version, '^', fits('^2.1.0', version), '~', fits('~2.1.0', version));
}
```

```text output
2.1.0 ^ true ~ true
2.1.9 ^ true ~ true
2.7.0 ^ true ~ false
3.0.0 ^ false ~ false
```

```pairs nd-q-031
Запись и что она разрешает
^2.1.0 = новое и правки: 2.9.4 подойдёт, 3.0.0 нет
~2.1.0 = только правки: 2.1.8 подойдёт, 2.2.0 нет
2.1.0 = ровно эта версия
* = вообще любая, и это плохая идея
> `^` стоит по умолчанию. Для версий вида `0.x` он строже: там сломать может и второе число.
```

## Замок

`^` разрешает разное, а команде нужно одно и то же. Поэтому точные версии всего дерева записаны в **`package-lock.json`**. Его кладут в Git.

```quiz nd-q-032
На сервере нужно поставить ровно то, что проверили. Какая команда?
- [ ] `npm install`
- [x] `npm ci`
- [ ] `npm update`
> `npm ci` берёт версии только из замка, удаляет старую папку и падает, если замок не совпал с `package.json`.
```

```order nd-q-033
Добавляем пакет по-взрослому
1. Посмотреть, кто его поддерживает и когда обновляли
2. `npm install имя`
3. Прогнать тесты
4. Положить в Git и `package.json`, и `package-lock.json`
> Папку `node_modules` в Git не кладут: её всегда можно собрать заново.
```

```compare javascript
npm install express
=== typescript
npm install -D @types/express
> Если пакет сам без типов, их ставят отдельно.
=== python
uv add fastapi
> Замок это `uv.lock`. Старый способ: `pip` и `requirements.txt`.
=== csharp
dotnet add package Serilog
> Имя склада NuGet, запись попадает в `.csproj`.
=== java kotlin
implementation("com.google.guava:guava:33.4.0-jre")
> Gradle или Maven, склад Maven Central. Версию обычно пишут точную.
=== swift
.package(url: "https://github.com/vapor/vapor", from: "4.0.0")
> `from` разрешает всё до следующей главной версии, как `^`.
=== rust
cargo add serde
> Запись `1.2` сама по себе значит `^1.2`. Замок `Cargo.lock`.
=== go
go get github.com/gin-gonic/gin
> Пакет это адрес репозитория, контрольные суммы лежат в `go.sum`.
=== php
composer require monolog/monolog
> Очень похоже: `^`, `composer.json`, `composer.lock`.
=== c cpp
vcpkg add port fmt
> Единого склада нет, популярны vcpkg и Conan.
```

```work
Чужой код это чужой код
Пакет выполняется с твоими правами: читает файлы, ходит в сеть. Бывало, что популярный пакет взламывали и внутрь клали вора паролей. Поэтому ставят немного, обновляют понемногу, в CI запускают `npm audit`, а свежим версиям дают отлежаться пару дней. Функцию на пять строк проще написать самому.
```

## Что запомнить

- `^` пускает новое, `~` только правки.
- Замок хранит точные версии, `npm ci` ставит по нему.
- Каждый пакет это код с твоими правами.
