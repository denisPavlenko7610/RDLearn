# Статус RDLearn

Последнее обновление: 2026-12-19. Источники статуса: требования в `Docs/01_GDD.md`, порядок этапов в `Docs/02_CODEX.md`, основной backlog `Docs/03_BACKLOG.md`, продолжение плана `Docs/22_BACKLOG_NEXT.md`, инструкции `Docs/29_CODEX_NEXT.md`.

**Правило учёта:** `[x]` означает, что наблюдаемый критерий проверен. `[ ]` вместе с пометкой partial/blocked означает, что условие реализовано частично или окружение не позволило его проверить. Наличие файла контента само по себе не означает его готовность к публикации.

## CF-200 — аудит реализации CF-001…199

| Диапазон | Итог | Факты и доказательства |
|---|---|---|
| CF-001…008 | Сделано | SDK `10.0.303`, Node 24.x и lockfile закреплены; React/Vite и .NET solution собираются; реальный Roslyn/WASM выводит Hello World и 42; `List<int>` работает; `CS0103` отображает координаты; бесконечный цикл остановлен terminate; отдельный origin блокирует доступ к storage родителя. Подробно: ниже и `ADR-001`. |
| CF-009 | Частично | CSP, origin/source/channel/request ID checks и hello/ready handshake реализованы; штатный обмен работает. Отдельный негативный сценарий с сообщением от третьего origin не выполнялся. |
| CF-010 | Сделано | После production build: 168 файлов суммарно, 41 981 164 байта, максимальный файл 5 485 568 байт (5,23 MiB). |
| CF-011 | Заблокировано доступом | Статические папки и CSP подготовлены; нет доступа к Pages проекту/публичному URL, поэтому live smoke test не запускался. Это явно отмечено в `Docs/03_BACKLOG.md`. |
| CF-012 | Сделано | Выбор и ограничения runner зафиксированы в `ADR-001`. |
| CF-013…036 | Открыто | Есть одностраничная лаборатория, но нет строгого TS (tsconfig не задаёт `strict`), router, экранов backlog, работающих настроек, мобильного меню и адаптивного аудита. |
| CF-037…053 | Частично | CF-039 выполнена: JSON Schema exercise v1 валидирует starter/tests/hints/solution. Course и lesson v1 схемы и package validator закрывают часть CF-037/038; Track и Article schema, контентный build gate, поиск и маршрутная загрузка отсутствуют. |
| CF-054…073 | Открыто | IndexedDB, repositories, миграции, экспорт/импорт и модель прогресса отсутствуют. |
| CF-074…095 | Частично | Реализованы минимальный C# transport, request ID, Run/Check, тесты функции, diagnostics, stdout/stderr, Stop/timeout и лимит размера исходника. Нет общего `LanguageRunner`, stdin, Monaco, строгой schema validation и жёсткого output/memory cap; reset без подтверждения. См. `ADR-001`. |
| CF-096…118 | Частично | В `content/courses/csharp/basic` лежат 20 draft уроков и 40 JSON заданий. Все 40 эталонов прошли .NET и WASM, а production runner отклонил неправильный вариант для каждого. Контент остаётся draft; граничные тесты Add выполнены в .NET и production WASM (по 3/3), а ревью содержания не завершено. |
| CF-119…139 | Открыто | Интегрированного справочника и страниц статей в приложении нет. Имеющиеся требования/черновики не считаются опубликованными статьями. |
| CF-140…148 | Частично | Добавлен ASP.NET Core Minimal API на .NET 10 с `/api/v1/health`; бизнес-эндпоинты и integration tests отсутствуют. Browser compilation остаётся полностью в WASM. |
| CF-149…166 | Частично | Production build, lockfile, headers и базовый README есть. Нет автоматических тестовых наборов, CI/deploy, браузерной матрицы, NOTICE и release checklist. CF-162/164 не закрываются до полного критерия. |
| CF-167…186 | Открыто | Дополнительные языковые runtime, курсы и PWA не реализованы. |
| CF-187…199 | Открыто | Синхронизация, другие runner и дополнительные инструменты не реализованы. |

CF-200: **выполнено** — все CF-001…199 сгруппированы по фактическому статусу, открытые и заблокированные задачи снабжены причиной и ссылкой на доказательства. Детальная разбивка CF-001…012 приведена ниже.

CF-201: **выполнено** — согласованы JSON Schema v1 курса, урока и задания; `npm run content:validate` принял существующий пакет: 1 курс, 20 уроков и 40 заданий. Проверяются уникальные ID/slug/module, ссылки, файлы body и prerequisites без циклов.

CF-202: **выполнено** — все 40 эталонов компилировались и выполнялись отдельными консольными проектами .NET 10; stdout совпал. Воспроизводимая команда `npm run content:verify-dotnet`, результаты по ID сохранены в `Docs/CF-202_DOTNET_REPORT.md`.

CF-203: **выполнено** — 40 эталонов прошли через production preview и собранный runtime Worker в Microsoft Edge; stdout в WASM совпал с эталонами CF-202 на .NET 10. Команда `npm run content:verify-wasm`; отчёт по ID — `Docs/CF-203_WASM_REPORT.md`.

CF-204: **выполнено** — каждому из 40 эталонов противопоставлен отдельный неверный ответ с уникальным выводом. Production WASM runner вернул `failed-tests` для всех; отчёт: `Docs/CF-204_NEGATIVE_REPORT.md`.

CF-205: **выполнено** — `int.MinValue`, `int.MaxValue` и их сумма проверены на настоящем .NET 10 и production WASM runner, оба runtime дали 3/3. Пустые значения неприменимы к контракту `Add(int, int)`. Отчёты: `Docs/CF-205_DOTNET_BOUNDARIES.md`, `Docs/CF-205_BOUNDARIES_REPORT.md`.

ASP.NET Core: добавлен `src/RDLearn.Api`, Minimal API на .NET 10 с `GET /api/v1/health`. `npm run dev` запускает API, React/Vite и runner; Vite проксирует `/api`. Это серверная основа приложения, но пользовательская компиляция остаётся в браузере. См. `ADR-004`.

## Фундамент и runner

| Задача | Статус | Проверенное условие |
|---|---|---|
| CF-001 | Сделано | `global.json` фиксирует .NET SDK 10.0.303; `.nvmrc` фиксирует Node 24.15.0; npm lockfile сохранён. |
| CF-002 | Сделано | `RDLearn.sln`, React/Vite app и runner собираются. |
| CF-003 | Сделано | C# `Hello, World!` выполняется после реальной компиляции Roslyn в .NET WASM. |
| CF-004 | Сделано | C# метод Add возвращает 42 при аргументах 19 и 23. |
| CF-005 | Сделано | `System.Collections.Generic.List<int>` компилируется и работает из пользовательского кода. |
| CF-006 | Сделано | Roslyn `CS0103` выводит строку, столбец и сообщение. |
| CF-007 | Сделано | Бесконечный цикл прекращён уничтожением Worker; после отмены следующий запуск прошёл. Проверен ручной Stop; автотаймаут 30 секунд реализован, отдельный 30-секундный прогон не проводился. |
| CF-008 | Сделано | Runner на другом origin; попытка доступа к `parent.localStorage` блокируется браузером. |
| CF-009 | Частично | CSP и проверки origin/source/channel/request ID работают в штатном сценарии; сообщение от третьего origin отдельно не посылалось. |
| CF-010 | Сделано | 168 файлов вместе; 40,04 MiB общий размер; максимальный файл 5,23 MiB. Cloudflare Pages документирует максимум 20 000 файлов на Free и 25 MiB на файл: [лимиты](https://developers.cloudflare.com/pages/platform/limits/). |
| CF-011 | Заблокировано | Нет доступного проекта или URL Pages для deploy. Два dist-каталога готовы; headers и env samples подготовлены. Публичный smoke test не объявляется. |
| CF-012 | Сделано | `Docs/ADR-001-browser-runner.md` обосновывает WasmSharp, границы origin, Worker и известные ограничения. |

## Проверки последнего прототипа

- `npm ci` — прошло после переименования workspaces и добавления Ajv; 0 уязвимостей.
- `npm run build` — production build runner и web прошёл.
- `dotnet build RDLearn.sln --configuration Release` — прошло, 0 warnings, 0 errors.
- `npm run content:validate` — прошло: 1 курс, 20 уроков, 40 заданий; связи и body-файлы разрешены.
- `npm run content:verify-dotnet` — прошло: 40/40 решений .NET 10, отчёт сохранён по ID.
- `npm run content:verify-wasm` — прошло: 40/40 решений в production Edge/WebAssembly runner; вывод совпал с .NET эталонами, плюс 3/3 integer boundary checks.
- CF-204 в той же команде — 40/40 заведомо неверных выводов отклонены как `failed-tests`.
- `npm run content:verify-dotnet-boundaries` — прошло: 3/3 проверок граничных `int` на настоящем .NET 10.
- `dotnet build RDLearn.sln --configuration Release` после добавления API — прошло, 0 warnings/errors.
- `npm run build` после переименования интерфейса и подключения API dev proxy — прошло.
- `npm run dev` — все три процесса стартовали; `/api/v1/health` ответил напрямую и через Vite proxy.
- `npm run publish:api` — React index включён в ASP.NET publish output; опубликованное приложение отдало index, три JS/CSS assets (200) и API health (200).
- `npm audit` — 0 vulnerabilities.
- Browser smoke test на раздельных `127.0.0.1`/`localhost`: `Hello, World!`, результат 42, `List<int>`, 3/3 тестов; compile error `CS0103`; исключение превращается в failed test; вечный цикл останавливается; повторный запуск работает; probe показывает отсутствие доступа к storage родителя.
- Измеренное время на этом компьютере: холодный Run — 3635 ms; warm Check — 246 ms; warm Run с List — 127 ms. Это разовые локальные замеры.

## Ограничения и следующие задачи

Runner не является ОС-песочницей и не имеет жёсткого ограничения памяти. Source ограничен 32 000 символов, отображаемый stdout — 16 KiB; memory stress не проверялся. Проверялся только один локальный браузер. Публичного деплоя, подделки сообщений с третьего origin, Firefox/WebKit и CI пока нет.

1. CF-206: проверить миграцию прогресса после появления локального хранилища; сейчас проверка заблокирована, поскольку CF-054…073 (IndexedDB и модель прогресса) ещё не реализованы.
2. CF-009: добавить негативный тест на сообщение от третьего origin.
3. CF-011: выполнить публичный smoke test при наличии доступа к бесплатному статическому хостингу.
