# RDLearn

RDLearn — образовательная платформа для практического изучения программирования и разработки игр. Основной стек
приложения — ASP.NET Core Minimal API на C#/.NET 10 и React/TypeScript. ASP.NET Core является единственным источником
учебного контента для web-клиента. Лаборатория C# остаётся браузерной: Roslyn компилирует пользовательский исходник
внутри .NET WebAssembly, а отдельный Web Worker выполняет программу и тесты. Исходный код не отправляется API.

## Требования

- .NET SDK `10.0.303`, закреплён в `global.json`. Нужен и для сборки runner.
- Node.js 24.x и npm; зависимости закреплены в `package-lock.json`.
- Рекомендуемая версия Node закреплена в `.nvmrc` (`24.15.0`).
- Браузер с WebAssembly, Web Worker, iframe и CSP.

В Windows PowerShell с запретом запуска `npm.ps1` используй `npm.cmd`.

Картинки, звук, шрифты и сжатые библиотеки лежат в Git LFS (список — в `.gitattributes`): до клонирования установи Git LFS и выполни `git lfs install`, в готовой копии — `git lfs pull`.

## Установка и проверка

```powershell
npm ci
npm run build
npm run content:validate
dotnet build RDLearn.sln --configuration Release
```

Команды линтера, тестов прогресса и проверки эталонов приведены в [инструкции по тестированию](Docs/16_TESTING.md).

## Локальная разработка

```powershell
npm run dev
```

`npm run dev` поднимает три процесса: ASP.NET Core API (`127.0.0.1:5180`), React/Vite (`127.0.0.1:5173`) и runner
(`127.0.0.1:5174`). Vite проксирует `/api` к ASP.NET. API health endpoint: `http://127.0.0.1:5180/api/v1/health`.

API предоставляет следующие endpoint'ы:

- `GET /api/v1/health` — состояние сервиса
- `GET /api/v1/courses` — каталог курсов
- `GET /api/v1/courses/{id}` — пакет курса
- `GET /api/v1/lessons/{courseId}/{lessonId}` — урок
- `GET /api/v1/exercises` — каталог упражнений
- `GET /api/v1/exercises/{id}` — упражнение
- OpenAPI-контракт по `/openapi/v1.json`

ASP.NET Core обязателен для работы web-клиента — весь контент загружается через API.

Команды для сборки и проверки production-версии приведены
в [инструкции по размещению](Docs/17_DEPLOYMENT.md#локальная-проверка-production).

## Добавление урока

Учебный контент C# находится в `content/courses/csharp/basic`.
Используй [пример урока](content/courses/csharp/basic/cs-lesson-001)
и [контракт контента v1](Docs/13_CONTENT_FORMAT.md) как основу:

1. Создай каталог урока с `lesson.json`, Markdown-файлом из поля `body` и JSON-файлами заданий. Назначь уроку и заданиям
   уникальные стабильные ID; укажи в манифесте урока `courseId`, `moduleId`, `order` и `exerciseIds`.
2. Добавь ID урока в `lessonIds` соответствующего модуля в `course.json`. При изменении существующего материала сохраняй
   его ID и увеличивай `revision`.
3. Подготовь измеримую цель, объяснение с работающим примером и ожидаемым результатом, типичную ошибку и два разных
   задания с подсказками и эталонным решением. Следуй [редакционному стандарту](Docs/18_CONTENT_GUIDELINES.md); новый
   контент оставляй `draft` до ревью.
4. Проверь структуру и связи командой `npm run content:validate`. Для эталонных решений запусти
   `npm run content:verify-dotnet` и `npm run content:verify-wasm`.

## Структура

- `apps/web/src/app` — маршруты и сборка оболочки. В `appearance`, `styles` и `components` лежат темы, общие стили и компоненты.
- `apps/web/src/learning` — функции обучения по разделам: каталог, курсы, уроки, повторение, прогресс и настройки.
- `apps/web/src/practice` — страницы практики, редактор и адаптер runner. В `infrastructure` — IndexedDB, Firebase и аналитика.
- `apps/web/src/assets` — фоны в `backgrounds`, персонажи по именам в `characters`, шрифты в `fonts` и звуки в `sounds`.
- `apps/web/test` — модульные проверки по функциям. `e2e` — сквозные сценарии.
- `apps/runner/src` — точка входа iframe, стили и ограничения рамки в `frame`, C# и Python Workers в `workers`.
- `packages/runner-protocol` — общий TypeScript-контракт сообщений web и runner.
- `src/RDLearn.Api` — ASP.NET Core Minimal API на .NET 10; единственный источник учебного контента.
- `content` — исходный учебный контент; статус черновиков отражён в документации.
- `content/schemas` и `tools/content/validate.mjs` — JSON Schema v1 и проверка связей пакета C#.
- `Docs` — требования, ADR, задачи и результаты проверок.

[Задачи](Docs/Tasks.md) · [Оглавление документации](Docs/README.md) · [Текущий статус](Docs/STATUS.md) · [Правила проекта](AGENTS.md)