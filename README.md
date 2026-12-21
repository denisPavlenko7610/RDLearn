# RDLearn

RDLearn — образовательная платформа для практического изучения программирования и разработки игр. Основной стек
приложения — ASP.NET Core Minimal API на C#/.NET 10 и React/TypeScript. Лаборатория C# остаётся браузерной: Roslyn
компилирует пользовательский исходник внутри .NET WebAssembly, а отдельный Web Worker выполняет программу и тесты.
Исходный код не отправляется API.

## Требования

- .NET SDK `10.0.303`, закреплён в `global.json`.
- Workload `wasm-tools` для сборки/поддержки browser runtime.
- Node.js 24.x и npm; зависимости закреплены в `package-lock.json`.
- Рекомендуемая версия Node закреплена в `.nvmrc` (`24.15.0`).
- Браузер с WebAssembly, Web Worker, iframe и CSP.

В Windows PowerShell с запретом запуска `npm.ps1` используй `npm.cmd`.

Для работы с медиа, перечисленными в `.gitattributes`, установи Git LFS и выполни `git lfs install`.

## Установка и проверка

```powershell
dotnet workload install wasm-tools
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
Локальный API предоставляет `GET /api/v1/health`, `GET /api/v1/courses`, `GET /api/v1/courses/{id}` и
OpenAPI-контракт по `/openapi/v1.json`.

ASP.NET Core не требуется для работы web-клиента: списки и материалы загружаются из статических файлов `/content/`,
а запуск C# выполняется отдельным runner в браузере. Чтобы работать без API, запусти web и runner в двух терминалах:

```powershell
npm run dev:web
npm run dev:runner
```

Web откроется на `http://127.0.0.1:5173`, runner — на `http://127.0.0.1:5174`. В этом режиме API-маршруты недоступны;
для полного локального сценария с API используй `npm run dev`.

Команды для сборки и проверки production-версии на отдельных origin приведены
в [инструкции по размещению](Docs/17_DEPLOYMENT.md#локальная-проверка-production).

## Статическая публикация

Для автономной лаборатории достаточно двух статических каталогов: `apps/web/dist` и `apps/runner/dist`. Сборка для
ASP.NET Core дополнительно включает сайт в публикацию API. Настройка адресов и CSP описана
в [инструкции по размещению](Docs/17_DEPLOYMENT.md).

## Структура

- `apps/web` — интерфейс и редактор.
- `apps/runner` — изолированная оболочка и worker для .NET/Roslyn runtime.
- `src/RDLearn.Runner.CSharp` — C# контракт данных runner.
- `src/RDLearn.Api` — ASP.NET Core Minimal API на .NET 10; сейчас предоставляет health endpoint.
- `content` — исходный учебный контент; статус черновиков отражён в документации.
- `content/schemas` и `tools/content/validate.mjs` — JSON Schema v1 и проверка связей пакета C#.
- `Docs` — требования, ADR и результаты проверок.
- `Tasks` — единый реестр CF-задач и порядок работ.

[Задачи](Tasks/README.md) · [Оглавление документации](Docs/README.md) · [Текущий статус](Docs/STATUS.md) · [Правила проекта](AGENTS.md)
