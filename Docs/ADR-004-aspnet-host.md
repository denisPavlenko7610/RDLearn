# ADR-004: ASP.NET Core host with React client

- Статус: принят. [ADR-012](ADR-012-static-hosting.md) переводит публичный сайт на статику; до переключения адреса действует этот документ. ASP.NET Core остаётся серверной основой.
- Дата: 2026-12-19. Обновлено: 2026-12-21.

## Контекст

Пользователь выбрал ASP.NET Core на C# как серверную основу RDLearn, React/TypeScript — как клиент. ASP.NET Core является единственным источником учебного контента для web-клиента: каталог курсов, пакеты курса, уроки и упражнения отдаются через `/api/v1`. Runner остаётся автономным браузерным приложением на .NET WebAssembly.

## Решение

ASP.NET Core раздаёт React SPA и `/api/v1` с одного origin. Frontend загружает весь контент исключительно через API — без fallback на статические файлы.

- `src/RDLearn.Api` — ASP.NET Core Minimal API на .NET 10. Локальный API доступен на `127.0.0.1:5180`.
- API endpoints:
  - `GET /api/v1/health` — состояние сервиса
  - `GET /api/v1/courses` — каталог курсов
  - `GET /api/v1/courses/{id}` — пакет курса
  - `GET /api/v1/lessons/{courseId}/{lessonId}` — урок
  - `GET /api/v1/exercises` — каталог упражнений
  - `GET /api/v1/exercises/{id}` — упражнение
- React остаётся отдельным Vite workspace. В dev режиме Vite проксирует `/api` к ASP.NET Core. `npm run dev` поднимает web, runner и API вместе.
- `npm run publish:api` собирает frontend и включает `apps/web/dist` в publish output ASP.NET, который раздаёт React файлы и API.
- C# runner остаётся отдельным origin/static app. Исходник пользователя не отправляется на ASP.NET и не исполняется на сервере.
- База данных, аккаунты, авторизация и внешние сервисы не добавляются до появления конкретной задачи.

## Последствия

- Серверная и клиентская части остаются на основном стеке C#/.NET и React/TypeScript.
- API является единственным источником учебного контента для web-клиента. Статическая публикация без API не поддерживается.
- ASP.NET hosting требует .NET 10 runtime.
- Изоляция пользовательского кода и отдельного runner origin остаётся architectural границей, а не задачей API.

## Проверка

`dotnet build RDLearn.sln --configuration Release`, `npm run build`, `dotnet test` и `npm run test:web` проходят.
