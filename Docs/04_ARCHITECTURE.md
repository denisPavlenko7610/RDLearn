# Архитектура v0.2
Дополнение к GDD. При конфликте зафиксировать ADR, не менять требования молча.
## Границы
Web — React/TypeScript. ASP.NET Core Minimal API на .NET 10 — серверное приложение и API проекта для локальной разработки и будущего динамического режима. Vite обслуживает React в dev и собирает статические файлы для публикации. Статический клиент может работать без API. Runner — отдельное приложение и origin, без доступа к данным основного сайта; он компилирует пользовательский C# в браузере через .NET WebAssembly/Roslyn. Content validation — локальный Node CLI.
## Зависимости
Core не зависит от инфраструктуры. Application зависит от Core. Infrastructure реализует порты Application. API является composition root. Frontend: pages → features → shared; инфраструктурные адаптеры подключаются через bootstrap. Не дублировать бизнес-логику в API без реального сценария.
## Контракты
ContentRepository: listCourses, getLesson, getExercise, search. ProgressRepository: completeLesson, recordAttempt, saveDraft, export, import. Runner: initialize, run, check, cancel, dispose. Каждый асинхронный запрос имеет ID и типизированный результат. Ошибки домена не смешивать с HTTP.
## Поток решения
Загрузить условие → восстановить черновик → отправить код runner → получить диагностику/тесты → сохранить попытку → атомарно начислить XP → обновить UI. Повторный ответ с тем же ID игнорируется.
## ADR
См. `Docs/ADR-NNN-*.md`. ADR-001 описывает browser runner, ADR-004 — разделение ASP.NET API и браузерного исполнения. Архитектурные решения фиксировать до изменения границ компонентов.
