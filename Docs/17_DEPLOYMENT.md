# Размещение RDLearn

## Локальная проверка production

После `npm ci` установи адреса для пары preview и собери оба приложения.

```powershell
$env:VITE_RUNNER_ORIGIN = 'http://localhost:4174'
$env:VITE_APP_ORIGIN = 'http://127.0.0.1:4173'
npm run build
npm run preview:web
```

Во втором терминале выполни `npm --workspace apps/runner run preview -- --host localhost`.

Для CF-207 открой web в чистом браузерном профиле без запущенного API. Дождись готовности runner. В песочнице Run на стартовом коде выводит `Hello, RDLearn!`. Ошибка неизвестной переменной даёт CS0103, повторный запуск после сброса проходит. Проверь отсутствие запросов к API. Для продуктового сценария используй критерии CF-2211.

## Публичное размещение

Публичный сайт — [статика на Cloudflare Pages](#статический-сайт-на-cloudflare-pages): `https://rdlearn.pages.dev`, runner — `https://rdlearn-runner.pages.dev`. Прежний сервис `https://rdlearn.onrender.com` на Render приостановлен 24.12.2026 и отвечает 503. ASP.NET Core остаётся поддерживаемым профилем с React на одном адресе. Перед выпуском повторно проверь лимиты, квоты, холодный старт и стоимость: бесплатный план Render не гарантирует постоянную доступность. [Render](https://render.com/docs/free) · [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/)

- Счётчик посетителей ([ADR-019](ADR-019-visit-counter.md)): сборка с `VITE_VISIT_COUNTER=on`, в Cloudflare — база D1 `rdlearn-visits` и привязка `VISITS` в проекте Pages `rdlearn` (Settings → Bindings, окружение Production). Перед публикацией Worker примени миграцию к базе; обработчики запросов таблицы не создают. Миграция `CREATE TABLE IF NOT EXISTS` безопасна для уже заполненной таблицы:

  ```powershell
  npx --yes wrangler@4.177.0 d1 execute rdlearn-visits --remote --file 'tools\deployment\pages\migrations\0001_create_months.sql' --yes
  ```

- Остаток лимита Firestore ([ADR-037](ADR-037-firestore-quota.md)): секрет `FIREBASE_USAGE_KEY` в проекте Pages `rdlearn` (Settings → Variables and Secrets, Production, тип Secret). Это весь JSON-ключ сервисного аккаунта с ролью Monitoring Viewer. Действует со следующей публикации.
- Явно задай `VITE_APP_ORIGIN` и `VITE_RUNNER_ORIGIN` при сборке. `VITE_SITE_URL` задаёт канонический HTTPS-origin для sitemap; если переменная не задана, используется `https://rdlearn.pages.dev`. Сборка также генерирует `robots.txt` с адресом sitemap. Конфигурация Vite генерирует `dist/_headers` для Pages. Для другого статического хоста настрой эквивалентные заголовки. [Правила Pages](https://developers.cloudflare.com/pages/configuration/headers/)
- `npm run publish:api` собирает оба приложения и включает web-артефакты в ASP.NET-публикацию. Runner выкладывается отдельно из того же коммита. Для CSP основного хоста задай `VITE_RUNNER_ORIGIN` и при запуске ASP.NET.
- Автономный профиль публикует `apps/web/dist` и `apps/runner/dist` на разных origin. При смене origin IndexedDB не переносится: прогресс возвращается после входа через Google, а черновики и прогресс без входа остаются на старом адресе.
- В публичном smoke проверь прямые ссылки и assets, CSP обоих origin, MIME `application/wasm`, кэширование, Run/Check/Stop, черновики и прогресс. Для ASP.NET-профиля дополнительно проверь `/api/v1/health` и 404 API; статический профиль не требует API. Запиши версии обоих артефактов, размер и холодный старт. При сбое верни совместимую пару сборок. Храни секреты в настройках CI вне переменных `VITE_*`.

## Статический сайт на Cloudflare Pages

Решение — [ADR-012](ADR-012-static-hosting.md), публичный адрес — `https://rdlearn.pages.dev`. На старом адресе Render код больше не запускается. `npm run build:static` собирает `dist/static-site`.

Страница прогресса показывает число файлов и размер последней Pages-публикации отдельно для сайта и runner, а также запас до лимита 20 000 файлов каждого проекта. Для прогноза при удвоении курсов CI считает страницы курсов и уроков в `courses/` и `learn/` и JSON в `content/courses/` и `content/lessons/`; глобальный список курсов и exercise-паки не масштабируются, так как паки используют фиксированные 256 файлов. Сайт добавляет к текущему счёту столько же курсовых файлов, сколько есть сейчас, предполагая тот же средний объём материалов. В runner курсовые файлы не размещаются, поэтому его прогноз не меняется. Это оценка сборки, не фактического использования аккаунта; общего лимита объёма в байтах нет. Данные генерирует CI в `release.json`, токен Cloudflare браузеру не передаётся.

`npm run verify:static-artifacts` предупреждает о каждом файле размером от 22 MiB и завершает проверку ошибкой, если файл превышает 25 MiB.
После этой проверки job `web-quality` добавляет к сводке GitHub Actions таблицу размеров, числа файлов, резерва квоты и оценки роста; в ней только агрегаты сборки.

Существующие проекты Pages используют production-ветку `master`. GitHub Actions собирает
`dist/static-site` для `rdlearn` и `apps/runner/dist` для `rdlearn-runner`. Адреса production заданы в workflow.
Для сверки на локальной машине используй те же значения `VITE_APP_ORIGIN`, `VITE_RUNNER_ORIGIN` и `VITE_SITE_URL`.

Проверка опубликованного сайта, собранного из того же commit: `npm run verify:static-site -- https://rdlearn.pages.dev`. Она сравнивает все адреса с ASP.NET и требует ответ 304 для уже загруженного файла.

Проверка на своём компьютере. Переменные обязательны: сверка сравнивает CSP.

```powershell
$env:VITE_RUNNER_ORIGIN = 'http://127.0.0.1:5174'
npm run build:static
dotnet build RDLearn.sln --configuration Release
npm run verify:static-site
npm run test:e2e:static
```

Первый запуск скачивает эмулятор Wrangler через `npx`; вход в Cloudflare не нужен.

## Публикация после CI

Workflow [CI](../.github/workflows/web-tests.yml) собирает оба приложения из текущего SHA, проверяет комплект,
записывает `/release.json` и сохраняет один архив артефактов. Job `publish-pages` допускается только для `master`
после `web-quality`, `dotnet`, `e2e` и `solutions`. При публикации он заново проверяет вершину `master`
и передаёт Wrangler этот архив. Сборки из pull request не публикуются. Одновременно выполняется одна публикация.

### Однократное подключение владельцем

1. В GitHub открой **Settings → Secrets and variables → Actions** и добавь два секрета репозитория:
   `CLOUDFLARE_ACCOUNT_ID` и `CLOUDFLARE_API_TOKEN`. Ограничь токен нужным аккаунтом и правом Cloudflare Pages Edit.
   [Настройка токена и GitHub Actions](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
2. Если в текущей сборке web включён Umami, перенеси публичные значения `VITE_ANALYTICS_SRC` и `VITE_ANALYTICS_ID`
   в переменные репозитория GitHub. При отсутствии обеих настроек счётчик выключен.
3. Для обоих проектов Pages отключи автоматическую публикацию production из Git через
   **Settings → Build → Branch control → Enable automatic production branch deployments**. Оставь production-ветку
   `master`. Сделай это до отправки workflow в `master`. При наличии ранее запущенной сборки дождись её завершения.
   [Управление Git-публикацией Pages](https://developers.cloudflare.com/pages/configuration/git-integration/#disable-automatic-deployments).
4. Отправь workflow в `master`, задай переменную репозитория `PAGES_RELEASE_ENABLED=true` и запусти **CI → Run workflow → master**. Подтверди,
   что `https://rdlearn.pages.dev/release.json` и `https://rdlearn-runner.pages.dev/release.json` содержат одинаковые
   commit, protocol и contentVersion от зелёного workflow. Затем пройди публичный smoke ниже.

Cloudflare публикует два проекта последовательными операциями. Workflow сохраняет ID предыдущих production
версий, загружает runner, затем web, и проверяет оба опубликованных манифеста. При ошибке он пытается восстановить
затронутую пару. Если восстановление не прошло, в логе есть ID для ручного отката. Между двумя загрузками возможен
короткий промежуток со смешанными версиями, поэтому изменения протокола должны поддерживать переход между релизами.
[Откат Pages](https://developers.cloudflare.com/api/pages/deployments/methods/rollback/).

## Очистка облачных копий (CF-2390)

Запускает владелец на своём компьютере, когда в Firebase Console занято больше 50% от 1 ГиБ. Решение —
[ADR-013](ADR-013-audience-and-income.md#2-облако-и-год-без-посещений).

1. В Firebase Console открой **Project settings → Service accounts → Generate new private key**. Сохрани файл вне
   репозитория: скрипт откажется читать ключ из папки проекта. Не клади ключ в GitHub и `VITE_*`.
2. Посчитай копии. Эта команда ничего не удаляет:

   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\Keys\rdlearn.json'
   node tools/cloud/clean-inactive.mjs
   ```

3. Удали: `node tools/cloud/clean-inactive.mjs --delete`, затем введи показанное число. Восстановить удалённое нельзя.
   За запуск удаляется не больше 5 000 учеников; остальных — на следующий день.
4. Удали файл ключа и сам ключ: **Google Cloud Console → IAM & Admin → Service Accounts → Keys**.

Каждый подсчёт читает все копии и расходует дневной лимит в 50 000 чтений, поэтому не запускай его много раз подряд.
Прерванный запуск можно повторить: скрипт найдёт учётные записи, у которых копия уже удалена. Копии без даты он не
трогает и показывает отдельно. Тесты: `npm run test:firestore`, нужна Java 25.

## Чек-лист выпуска (CF-165)

Отметь каждый пункт и сохрани результаты в отчёте релиза. Не отмечай полный публичный smoke или rollback пройденным, пока он не выполнен на целевых хостах. Текущие targets и origins известны; публикация идёт из `master`.

### До публикации

- [ ] Выбери профиль: ASP.NET Core с web на основном origin и runner на отдельном origin либо два автономных статических сайта. Зафиксируй HTTPS URL, владельцев хостов и настроенные `VITE_APP_ORIGIN`, `VITE_RUNNER_ORIGIN` и `VITE_SITE_URL`; секреты не помещай в `VITE_*`.
- [ ] Зафиксируй commit кандидата; проверь успешный CI для этого же commit. Release gate включает `npm ci`, `node tools/docs/validate.mjs`, `npm run content:validate`, `npm run test:content`, `npm run content:verify-articles`, `npm run test:web`, `npm run test:deployment`, `npm run test:e2e`, `npm run build`, `npm run verify:static-artifacts`, `dotnet build RDLearn.sln --configuration Release` и `dotnet test RDLearn.sln --configuration Release`. Для релиза C# контента также выполни `npm run content:verify-dotnet` и `npm run content:verify-wasm`.
- [ ] Собери оба приложения из одного commit с production origins. Для ASP.NET-профиля используй `npm run publish:api`, а runner опубликуй отдельно из того же commit; для автономного профиля опубликуй `apps/web/dist` и `apps/runner/dist`. Убедись, что CSP и заголовки соответствуют выбранным origin-ам.
- [ ] Сохрани текущие production-версии и последний заведомо рабочий комплект web/API и runner, их конфигурацию без секретов и способ восстановления через историю релизов хоста либо сохранённые артефакты. Проверь, что rollback-комплект совместим между собой.
- [ ] Выполни локальный production smoke по [инструкции](#локальная-проверка-production), включая сценарий CF-2211 из [стратегии тестирования](16_TESTING.md#сквозная-проверка-cf-2211).

### Публичный smoke после публикации

- [ ] Открой каждый HTTPS-origin и проверь сертификат, главную страницу, прямые ссылки и перезагрузку маршрутов каталога, курса, урока и упражнения; в DevTools проверь отсутствие ошибок загрузки и нарушений CSP.
- [ ] Проверь доступность assets, корректный MIME `application/wasm`, кэширование и security headers на обоих origin. В ASP.NET-профиле дополнительно проверь `/api/v1/health` (`200`, `status: "ok"`) и ожидаемый `404` неизвестного API-маршрута; в статическом профиле API не обязателен.
- [ ] Дождись готовности runner и проверь Run, Check и Stop на известном упражнении. Убедись, что результат Check, черновик и прогресс сохраняются после reload и что после входа прогресс сам появляется в другом браузере.
- [ ] Проверь ключевую навигацию с клавиатуры и узкий viewport. Для учебного сценария проверь отсутствие сетевых запросов к API, если выбран автономный статический профиль.
- [ ] Запиши время и результат каждого пункта, URL обоих origin, commit, версии web/API и runner, версию/ревизию контента, размеры артефактов и время холодного старта. Приложи ссылку на CI run и перечисли известные дефекты; для непроверенного пункта укажи причину.

### Откат

1. Начни откат при недоступности сайта/API, сломанной загрузке runner, ошибках CSP или провале критического сценария обучения. Зафиксируй симптом и commit, не удаляй данные браузера и не маскируй проблему повторной публикацией только одного компонента.
2. Через подтверждённый механизм хостинга верни последнюю рабочую версию. Web/API и runner должны составлять совместимую пару из одного ранее проверенного релиза; при автономном профиле восстанови обе версии, при ASP.NET-профиле — опубликованный API/web и соответствующую версию runner.
3. После восстановления повтори доступность, health check (если есть API), проверку CSP и MIME WASM, запуск runner, Run/Check и reload с сохранённым тестовым прогрессом. Подтверди, что пользовательские данные не удалены и приложение работает на ожидаемых версиях.
4. Запиши причину отката, восстановленные commit/версии, время и результаты повторной проверки. Если релиз уже изменил локальную IndexedDB и старая версия не может безопасно прочитать новые данные, останови дальнейшие разрушительные действия и зафиксируй блокер для совместимого исправления.

**Отчёт релиза:** commit и CI run; профиль и URL; версии runtime и контента; команды и результаты; размеры артефактов и холодный старт; известные дефекты и непроверенные пункты; решение о выпуске; при откате — причина, версии восстановленной пары и результат smoke после отката.

Критерии выпуска — [этап C](../Tasks_archive/ROADMAP.md). Фактическое состояние — [STATUS](STATUS.md).
