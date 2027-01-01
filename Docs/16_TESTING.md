# Стратегия тестирования

## Команды из корня репозитория

| Проверка                                                                                | Команда                                                    |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Реестр задач и внутренние ссылки                                                        | `node tools/docs/validate.mjs`                             |
| Установка по корневому lockfile                                                         | `npm ci`                                                   |
| TypeScript и production-сборка                                                          | `npm run build`                                            |
| Линтер React-приложения                                                                 | `npm --workspace apps/web run lint`                        |
| Форматирование web-кода и тестов                                                        | `npm --workspace apps/web run format:check`                |
| Frontend unit tests, включая прогресс и логику интерфейса                               | `npm run test:web`                                         |
| CSP origins и заголовки production-сборок web/runner                                    | `npm run test:deployment`                                  |
| Playwright E2E: браузеры, навигация, runner, offline и backup/restore                   | `npm run test:e2e`                                         |
| Контраст текстовых пар тёмной и светлой тем по WCAG AA                                  | `npm run test:web`                                         |
| Схемы и связи чернового пакета                                                          | `npm run content:validate`                                 |
| Покрытие видимых уроков связанными заданиями                                             | `npm run content:coverage`                                 |
| Нужна ли миграция манифестов (dry-run, файлы не меняются)                              | `npm run content:migrate`                                  |
| Схемы Article v1 и C#-примеры статей на .NET 10                                         | `npm run test:content` и `npm run content:verify-articles` |
| .NET solution                                                                           | `dotnet build RDLearn.sln --configuration Release`         |
| ASP.NET Core integration tests                                                          | `dotnet test RDLearn.sln --configuration Release`          |
| Эталоны и границы на .NET 10                                                            | `npm run content:verify-dotnet`                            |
| Примеры, предсказания и эталоны Lua | `npm run content:verify-lua` |
| Эталоны, неверные ответы, границы, stdin, координаты диагностики и лимиты вывода в WASM | `npm run content:verify-wasm`                              |
| Редактор, C#-подсветка, ввод и lazy-load в production Edge                                | `npm run web:verify-editor`                                |
| Адаптивность страниц, сохранение прогресса и переход по закладке в production Edge      | `npm run web:verify-responsive`                            |
| Количество, размер файлов и пороги статических сайтов                                   | `npm run verify:static-artifacts`                          |
| Зависимости                                                                             | `npm audit`                                                |

GitHub Actions workflow `.github/workflows/web-tests.yml` запускается на `push` и `pull_request`: web quality включает
сборку, линтер, unit/content/deployment tests, лимиты статических артефактов и сводку ресурсов Pages без секретных значений; отдельные jobs выполняют проверку примеров статей,
.NET build/integration tests, эталоны и неверные решения в .NET и WASM и Playwright E2E в Chromium, Firefox и WebKit. Ошибка любого job делает workflow неуспешным. Чтобы запретить merge без
зелёного CI, требуемые status checks нужно включить в branch protection или repository rulesets GitHub.

После всех проверок commit из `master` попадает в ветку `production`, см. [публикацию после CI](17_DEPLOYMENT.md#публикация-после-ci).

Проверка WASM запускает Edge на Windows и Chromium из Playwright на других системах; другой браузер задаёт `RDLEARN_EDGE_PATH`. Она читает отчёт CF-202, поэтому при изменении эталонов сначала запусти .NET-проверку. Обе команды обновляют
отчёты CF-202–205 в `Docs/`. Для ручного production smoke
используй [инструкцию по размещению](17_DEPLOYMENT.md#локальная-проверка-production).
`web:verify-editor` запускается после `npm run build --workspace apps/web`; требуется Microsoft Edge (или путь через
`RDLEARN_EDGE_PATH`). Проверка подтверждает, что главная не загружает редактор, а `/playground` отображает и принимает ввод.
`web:verify-responsive` также запускается после production-сборки и в Edge проверяет отсутствие горизонтального overflow
на основных маршрутах при viewport 360, 768, 1024, 1440 и 1920 px, а на практике и в песочнице — долю ширины редактора,
видимость кнопок и панели каждой мобильной вкладки. Нужен запущенный API на 5180 (`npm run dev:api`). Затем проверяет сохранение прогресса и закладки в IndexedDB после
перезагрузки, а также переход по ссылке с `/bookmarks` к опубликованному уроку.
`test:e2e` самостоятельно запускает Vite web и runner dev-серверы во всех трёх проектах: Microsoft Edge на Windows
(Chromium на других платформах), Firefox и WebKit. Негативная проверка runner отправляет в обработчик синтетический
`MessageEvent` с `source` родительского окна и origin третьего сайта, проверяя отказ до запуска runtime. Перед запуском установи браузеры Playwright командой
`npx playwright install chromium firefox webkit`; на Windows системный Edge устанавливать через Playwright не нужно.
Клавиатурный сценарий подтверждает видимый focus на учебных ссылках в Edge и Firefox и на мобильных панелях во всех
трёх движках. В установленном Playwright WebKit клавиша Tab не переводит focus на ссылки, поэтому навигация там
проверяется на панельных кнопках при прямом открытии упражнения. Сценарий потери сети блокирует загрузку локальных
WASM runtime-ресурсов, проверяет сообщение об ошибке и кнопку повтора, затем восстанавливает загрузку и подтверждает
готовность runner. Автоматическое сохранение в облако, срочную запись после задания и повтор после сбоя проверяет
`apps/web/test/cloud/cloud-account.test.mjs` на тестовом облаке.

## Целевое покрытие

Unit: расчёт XP, merge, нормализация вывода, фильтры, контент, переход редактора к диагностике. Integration: IndexedDB транзакции,
миграции, API, runner protocol. E2E Playwright smoke запускает C#-задание и проверяет прямые маршруты каталога, курса,
урока и упражнения после открытия URL и reload в Edge/Chromium, Firefox и WebKit. Backup/restore сравнивает все восемь
таблиц IndexedDB; тема и прямая ссылка на статью остаются отдельными сценариями.
Матрица: Chromium, Firefox, WebKit; desktop/mobile; slow network, offline после загрузки (если поддерживается), пустое
хранилище, отказ записи. Реальный runtime тестировать отдельно от mock. Контент: все эталоны проходят тесты, заведомо
неверные решения не проходят. Accessibility: клавиатурные переходы, видимый focus и reduced motion покрыты E2E;
контраст текстовых пар обеих тем проверяется на WCAG AA в unit-тесте. Screen reader и aria-live остаются отдельными проверками.
Release gate: build, lint, typecheck, unit, integration, e2e smoke, content validation, размер артефактов. Непроверенное
помечать явно. Не отключать тест ради зелёной сборки.

## Регрессия CF-209 — C# в dev-режиме

1. Выполни `npm ci` и `npm run dev` из корня репозитория. После старта API проверь `http://127.0.0.1:5180/api/v1/health`
   и `http://127.0.0.1:5173/api/v1/health`. Оба адреса должны вернуть HTTP 200 и `status: "ok"`.
2. Открой `http://127.0.0.1:5173` в чистом профиле браузера. После состояния «Runner готов» нажми «Проверить» с исходным
   кодом. Ожидаются 6/6 успешных тестов.
3. Замени метод на `public static int Add(int left, int right) { while (true) {} }`. Нажми «Запустить», затем
   «Остановить». Ожидается статус `cancelled`. Нажми «Сбросить» и отмени подтверждение: изменённый код должен сохраниться.
   Повтори сброс, подтверди его и нажми «Проверить». Ожидаются 6/6 успешных тестов.
4. Повтори запуск с бесконечным циклом и дождись штатного таймаута в 30 секунд. Ожидается статус `timeout`. Сбрось
   исходник, подтверди сброс и снова проверь 6/6.

## Сквозная проверка CF-2211

1. Собери оба приложения и запусти статический production preview по [инструкции](17_DEPLOYMENT.md#локальная-проверка-production). Проверь сценарий ниже в чистом браузерном профиле.
2. Для ASP.NET-профиля используй те же origin и `npm run publish:api`. Останови Vite preview сайта. Из `src/RDLearn.Api/bin/Release/net11.0/publish` запусти `dotnet RDLearn.Api.dll --urls http://127.0.0.1:4173`. Runner preview оставь на прежнем origin. Повтори сценарий в новом профиле.
3. Открой `/learn`, перейди в «Вывод в консоль: Console.WriteLine», затем открой «Сигнал» по ссылке `/practice/cs-ex-001`. Выполни `Console.WriteLine("WRONG");` кнопкой «Запустить». Вывод появляется без попытки и XP.
4. Нажми «Проверить». Дождись сохранения первой попытки и перезагрузи страницу. Черновик должен содержать WRONG, сохранённый результат — failed-tests 0/1, XP — 0.
5. Замени WRONG на READY и нажми «Проверить». После сохранения второй попытки перезагрузи страницу. Проверь черновик, passed 1/1 и 10 XP.
6. Повтори Check. Ожидаются три попытки, прежние 10 XP и одно событие `exercise-completed` для `cs-ex-001` в IndexedDB. В Network запросы к API от учебного сценария отсутствуют.
