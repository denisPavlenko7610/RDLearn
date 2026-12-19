# RDLearn — задание для Codex

## Роль и цель
Ты ведущий разработчик образовательной платформы RDLearn. Прочитай 01_GDD.md и 03_BACKLOG.md. Реализуй проект по этапам, не пытайся выполнить весь backlog одним изменением. Сначала обследуй репозиторий и зафиксируй решения. Если он пуст, создай структуру ниже. Не удаляй существующие файлы пользователя без необходимости. Все изменения должны быть проверяемыми, простыми и расширяемыми.

## Архитектура репозитория
```text
RDLearn/
  apps/web/src/
    app/                 # bootstrap, routing, providers
    pages/               # композиция экранов
    features/
      learning/
      practice/
      knowledge/
      progress/
      playground/
      bookmarks/
      projects/
      settings/
    shared/              # UI, types, utils, config
    infrastructure/      # IndexedDB, content, runner transport
  src/
    RDLearn.Core/           # доменные модели и правила
    RDLearn.Application/    # use cases, порты
    RDLearn.Infrastructure/ # адаптеры будущего API
    RDLearn.Api/            # ASP.NET Core, локальный режим
    RDLearn.Runner.CSharp/  # .NET browser runtime, Roslyn
    RDLearn.ContentTool/    # валидация и генерация контента
  content/
    courses/csharp/
    courses/unity/
    knowledge/
    exercises/
    projects/
    locales/
  tests/
    Core.Tests/
    Api.Tests/
    Runner.Tests/
    e2e/
  docs/
  .github/workflows/
  README.md
  AGENTS.md
  RDLearn.sln
```
Core не зависит от Application/Infrastructure. Application зависит от Core. Infrastructure реализует порты Application. Api — composition root. Runner не зависит от API и не загружает серверные зависимости. Frontend использует feature-first, без циклических импортов. Не дублируй сложную бизнес-логику на двух языках: в MVP прогресс принадлежит frontend; C# Core содержит только правила, реально используемые API/runner/content tooling. Не создавать пустые абстракции ради Clean Architecture.

## Этап 0 — обязательный технический spike
1. Зафиксируй SDK .NET 10, поддерживаемую Node LTS, lockfile и версии пакетов. Создай минимальный React UI и Worker runner.
2. Проверь Roslyn: компиляция Hello World, метод Add, диагностическая ошибка, исключение, бесконечный цикл, повторный запуск, проверка нескольких тестов. Сравни собственный адаптер с WasmSharp, проверь лицензию и поддержку. Не имитируй результат компиляции.
3. Запускай runner в изолированном origin; проверь CSP, CORS, postMessage, отсутствие доступа к основному хранилищу, terminate. Если надёжная изоляция или динамическая загрузка не работает, остановись и опиши blocker.
4. Измерь cold/warm startup, размер dist, максимальный файл и количество файлов. Проверь размещение на Cloudflare Pages при наличии доступа; иначе подготовь конфигурацию и пометь проверку как невыполненную.
5. Запиши результаты в docs/ADR-001-browser-runner.md. Не продолжай массовую генерацию курса до принятия решения по runner.

## Этап 1 — каркас и дизайн
Реализуй routes из GDD, layout, header/footer, темы, responsive, keyboard navigation, компоненты Button/Card/Badge/Progress/CodeBlock/EmptyState/ErrorState. Главная, каталог, страница курса, урок, практика, справочник, прогресс, проекты, настройки. Используй реальные данные из fixtures, не мёртвые кнопки. Не добавляй выдуманные ссылки автора. Конфигурация author.json с nullable URL; отсутствующие ссылки скрываются. Русская локаль по умолчанию, все UI строки в словаре.

## Этап 2 — контент и прогресс
Создай schemaVersion для manifest, course, lesson, exercise, article, authorProject. Валидация: уникальные ID, ссылки, slug, locale, prerequisites без циклов, существование файлов, тестовые спецификации. Markdown без произвольного HTML; санитизация и безопасные ссылки. ContentTool генерирует каталог, search index и статические HTML страницы. Контент загружается по маршруту. Dexie migrations, repositories, autosave, idempotent XP, export/import с preview и подтверждением replace. Добавь тесты на повторное завершение, merge, новую ревизию и повреждённый импорт.

## Этап 3 — редактор и проверка
Lazy-load Monaco; выделение синтаксиса, reset с подтверждением, stdin, stdout/stderr, diagnostics, Run/Check/Stop. Интерфейс LanguageRunner с initialize/run/check/cancel/dispose. Статусы и request ID предотвращают гонки. Worker выполняет тесты; пользовательский код не отправляется на сервер. Таймаут, ограничение вывода, обработка ошибок и восстановление после terminate. Никаких фиктивных hidden tests: публичные тесты доступны в статических файлах. Сохранение решения только после реального успешного Check. Playground использует тот же runner без обязательных тестов. Unity задачи маркируются как C# simulation или external project.

## Этап 4 — MVP контент
Создай 20 уроков C#, 40 проверяемых задач, 15 статей, 5 уроков Unity по GDD. У каждого упражнения starter code, reference solution, test cases, hints, explanation, difficulty. Прогони эталонные решения и намеренно неверные варианты. История краткая и оригинальная. Не копируй сторонние курсы. Не создавай десятки почти одинаковых задач. Отдельно отмечай версии Unity/.NET и несовместимость browser runtime.

## Этап 5 — backend как учебный модуль
ASP.NET Core Minimal API, DI, validation, OpenAPI, ProblemDetails, health endpoint, GET /api/v1/courses и GET /api/v1/courses/{id} из того же content manifest. Integration tests через WebApplicationFactory. Локальный запуск документирован. Публичный frontend не зависит от API. Не вводить EF Core, авторизацию или БД до отдельной задачи синхронизации. Не публиковать API на платный сервис.

## Этап 6 — релиз
CI: npm ci, lint, typecheck, vitest, dotnet restore/build/test, content validation, production build, asset budget check, Playwright smoke. Подготовь Cloudflare Pages deploy, headers, маршрутизацию, отдельный runner origin, sitemap, robots, 404. Проверить прямые URL и reload. Не хранить secrets в репозитории. README: команды запуска, тестов, сборки, добавления урока и задания, обновления runtime, резервного копирования, публикации. NOTICE и список лицензий. Не утверждать, что deployment выполнен, если не было доступа.

## Правила работы агента
Перед каждым этапом перечисли изменяемые файлы и критерии. Реализуй вертикальный срез, затем запускай проверки. Не добавляй микросервисы, Kubernetes, CQRS framework, MediatR, платные SDK, AI API или лишние зависимости. Используй строгий TypeScript, nullable C#, CancellationToken для API, понятные имена, небольшие компоненты. Не отключай тесты и проверки ради зелёного CI. Не использовать TODO как замену обязательной функции. В конце каждой задачи сообщи: что сделано, какие команды выполнены и их результат, что не проверено, известные ограничения, следующая задача. Обновляй docs/STATUS.md и ADR при архитектурных изменениях.

## Definition of Done MVP
Пользователь открывает сайт без аккаунта, выбирает курс, читает урок, запускает настоящий C# код, получает диагностические сообщения, исправляет ошибку, проходит тесты, видит прогресс, перезагружает страницу, восстанавливает данные из JSON. База знаний доступна по прямому URL. Все основные страницы адаптивны. Сайт не требует платного сервера. Сборка и проверки проходят, ограничения хостинга измерены. Любая невыполненная проверка явно указана.
