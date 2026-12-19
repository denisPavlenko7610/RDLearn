# ADR-004: ASP.NET Core host with React client

- Статус: принят.
- Дата: 2026-12-19.

## Контекст

Пользователь выбрал ASP.NET Core на C# как серверную основу RDLearn, React/TypeScript — как клиент. Требования этапа 0
при этом требуют запускать C# ученика в браузере через .NET WebAssembly и Roslyn, а статическая публикация должна
оставаться возможной без обязательного backend.

## Решение

Основной профиль публикации — ASP.NET Core раздаёт React и `/api/v1` с одного origin, runner размещается отдельно.
Для первого бесплатного релиза рассматриваются Render Free и Cloudflare Pages Free. Критерии выпуска описаны
в [инструкции по публикации](17_DEPLOYMENT.md).

- `src/RDLearn.Api` — ASP.NET Core Minimal API на .NET 10. Локальный API доступен на `127.0.0.1:5180`; текущий
  endpoint — `GET /api/v1/health`.
- React остаётся отдельным Vite workspace. В dev режиме Vite проксирует `/api` к ASP.NET Core. `npm run dev` поднимает
  web, runner и API вместе.
- `npm run publish:api` собирает frontend и включает `apps/web/dist` в publish output ASP.NET, который раздаёт React
  файлы и API.
- C# runner остаётся отдельным origin/static app. Исходник пользователя не отправляется на ASP.NET и не исполняется на
  сервере.
- Статические `apps/web/dist` и `apps/runner/dist` можно публиковать независимо; API не обязателен для учебной
  лаборатории или бесплатного статического размещения.
- База данных, аккаунты, авторизация и внешние сервисы не добавляются до появления конкретной задачи.

## Последствия

- Серверная и клиентская части остаются на основном стеке C#/.NET и React/TypeScript.
- API сейчас намеренно мал: только health endpoint. Курсы, прогресс и синхронизация не подключены.
- ASP.NET hosting требует .NET 10 runtime; для полностью статической публикации сервер не нужен.
- Изоляция пользовательского кода и отдельного runner origin остаётся архитектурной границей, а не задачей API.

## Проверка

`dotnet build RDLearn.sln --configuration Release`, `npm run build` и `npm run publish:api` проходят. Опубликованное
приложение отдало React index и три ссылки на assets (200); `/api/v1/health` вернул `status=ok`.