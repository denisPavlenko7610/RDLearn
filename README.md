# RDLearn

RDLearn — образовательная платформа для практического изучения программирования и разработки игр. Основной стек приложения — ASP.NET Core Minimal API на C#/.NET 10 и React/TypeScript. Лаборатория C# остаётся браузерной: Roslyn компилирует пользовательский исходник внутри .NET WebAssembly, а отдельный Web Worker выполняет программу и тесты. Исходный код не отправляется API.

Бренд продукта — **RDLearn**. Прежнее имя CodeFrontier больше не используется в интерфейсе или сборке. Идентификаторы backlog `CF-001…CF-300` сохранены для ссылок в проектной документации.

## Требования

- .NET SDK `10.0.303`, закреплён в `global.json`.
- Workload `wasm-tools` для сборки/поддержки browser runtime.
- Node.js 24.x и npm; зависимости закреплены в `package-lock.json`.
- Рекомендуемая версия Node закреплена в `.nvmrc` (`24.15.0`).
- Браузер с WebAssembly, Web Worker, iframe и CSP.

Git LFS установлен для этого checkout. Если работаешь с крупными медиа уроков, установи Git LFS на новой машине (`git lfs install`); правила для изображений, аудио/видео и исходников Unity заданы в `.gitattributes`. Сейчас LFS-файлов в репозитории нет.

## Установка и проверка

```powershell
dotnet workload install wasm-tools
npm ci
dotnet build RDLearn.sln --configuration Release
npm run build
npm run content:validate
npm run content:verify-dotnet
npm run content:verify-wasm
npm audit
```

## Локальная разработка

```powershell
npm run dev
```

`npm run dev` поднимает три процесса: ASP.NET Core API (`127.0.0.1:5180`), React/Vite (`127.0.0.1:5173`) и runner (`127.0.0.1:5174`). Vite проксирует `/api` к ASP.NET. API health endpoint: `http://127.0.0.1:5180/api/v1/health`.

Для проверки production runner на раздельных origin (app: `127.0.0.1`, runner: `localhost`), собери так и запусти оба preview:

```powershell
$env:VITE_RUNNER_ORIGIN = 'http://localhost:4174'
$env:VITE_APP_ORIGIN = 'http://127.0.0.1:4173'
npm run build
npm run preview:web
```

Во втором терминале выполни `npm run preview:runner`; открой `http://127.0.0.1:4173`.

## Статическая публикация

React-приложение и runner можно опубликовать как два независимых статических каталога: `apps/web/dist` и `apps/runner/dist`. ASP.NET Core API — отдельное .NET приложение для локального и будущего динамического режима; для статического режима оно не требуется. Перед production build задай `VITE_RUNNER_ORIGIN` и `VITE_APP_ORIGIN` реальными адресами. В `apps/web/public/_headers` и `apps/runner/public/_headers` укажи те же домены в CSP. Сервер компиляции не нужен. Публичный деплой не выполнен; проверка Pages отмечена в статусе как незавершённая.
React-приложение и runner можно опубликовать как два независимых статических каталога: `apps/web/dist` и `apps/runner/dist`. Для ASP.NET размещения `npm run publish:api` собирает фронтенд и включает его файлы в публикацию `RDLearn.Api`; ASP.NET раздаёт React и обслуживает `/api/v1/health`. Runner остаётся отдельным статическим origin для изоляции. Статический режим не требует API и по-прежнему может быть размещён бесплатно без облачных функций. Перед production build задай `VITE_RUNNER_ORIGIN` и `VITE_APP_ORIGIN` реальными адресами. В `apps/web/public/_headers` и `apps/runner/public/_headers` укажи те же домены в CSP. Сервер компиляции не нужен. Публичный деплой не выполнен; проверка Pages отмечена в статусе как незавершённая.

## Структура

- `apps/web` — интерфейс и редактор.
- `apps/runner` — изолированная оболочка и worker для .NET/Roslyn runtime.
- `src/RDLearn.Runner.CSharp` — C# контракт данных runner.
- `src/RDLearn.Api` — ASP.NET Core Minimal API на .NET 10; сейчас предоставляет health endpoint.
- `content` — исходный учебный контент; статус черновиков отражён в документации.
- `content/schemas` и `tools/content/validate.mjs` — JSON Schema v1 и проверка связей пакета C#.
- `Docs` — требования, backlog и ADR; см. [статус](Docs/STATUS.md).

Сначала прочитай [AGENTS.md](AGENTS.md), затем `Docs/01_GDD.md`, `Docs/02_CODEX.md`, `Docs/03_BACKLOG.md` и релевантные спецификации. Актуальная карта задач — [CF-200 audit](Docs/STATUS.md).
