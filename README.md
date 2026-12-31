# RDLearn

RDLearn — образовательная платформа для практического изучения программирования и разработки игр. Основной стек
приложения — ASP.NET Core Minimal API на C#/.NET 11 и React/TypeScript. ASP.NET Core является единственным источником
учебного контента для web-клиента. Лаборатория C# остаётся браузерной: Roslyn компилирует пользовательский исходник
внутри .NET WebAssembly, а отдельный Web Worker выполняет программу и тесты. Исходный код не отправляется API.

## Требования

- .NET SDK `11.0.101`, закреплён в `global.json`. Нужен и для сборки runner.
- Node.js 24.x и npm; зависимости закреплены в `package-lock.json`.
- Рекомендуемая версия Node закреплена в `.nvmrc` (`24.22.1`).
- Для `npm run test:runner` нужна команда `python` версии 3.14, как в CI. Проверки потоков C++ используют
  `WebAssembly.Suspending`, доступный в указанной версии Node.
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

- `apps/web` — React и TypeScript. В `src/app` находятся маршруты и оболочка сайта, в `src/learning` — каталог, уроки и прогресс, в `src/practice` — редактор и запуск заданий, в `src/infrastructure` — хранилища и интеграции.
- `apps/runner` — приложение на отдельном origin, где выполняется код ученика. В `src/workers` находятся среды C#, Python, JavaScript, TypeScript, Lua, SQL и других языков, в `src/live` — интерактивные предпросмотры.
- `packages` — общие контракты и инструменты. `runner-protocol` описывает сообщения между web и runner, `live-page` — контракт и проверки интерактивных страниц, `test-kit` — инструменты проверки заданий.
- `src/RDLearn.Api` — ASP.NET Core Minimal API на .NET 11 и единый источник учебного контента для web. `src/RDLearn.Api.Tests` содержит тесты API, а `src/RDLearn.Runner.Wasm` — .NET WebAssembly-часть runner.
- `content` — исходники курсов и статей, каталог направлений и уровней, JSON Schema. `tools/content` содержит валидатор структуры и связей, а также команды проверки учебных примеров.
- `tools/deployment` — сборка и проверка публикации. Локально web обращается к API, а на Cloudflare Pages получает статические копии его ответов. Runner публикуется отдельно.
- `apps/web/test` и `apps/runner/test` — тесты приложений, `e2e` — сквозные сценарии Playwright.
- `Docs` — требования, архитектурные решения, план работ и результаты проверок.

[Задачи](Docs/Tasks.md) · [Оглавление документации](Docs/README.md) · [Текущий статус](Docs/STATUS.md) · [Правила проекта](AGENTS.md)