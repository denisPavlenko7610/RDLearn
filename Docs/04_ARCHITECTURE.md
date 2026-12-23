# Архитектура

## Текущие компоненты

ASP.NET Core Minimal API на .NET 10 — основной хост RDLearn. Он раздаёт React/TypeScript SPA и `/api/v1` с одного
origin. Vite обслуживает React в dev и собирает статические файлы для публикации.
Статический клиент может работать без API. Runner — отдельное приложение и origin, без доступа к данным основного сайта;
он компилирует пользовательский C# в браузере через .NET WebAssembly/Roslyn. Content validation — локальный Node CLI.
Локальный прогресс хранится в IndexedDB через Dexie. Состав таблиц и миграции описаны
в [ADR-005](ADR-005-local-progress-storage.md), подключение к интерфейсу отслеживается в [статусе](STATUS.md).

## Поставка контента

Статический клиент и ASP.NET Core используют общий набор артефактов опубликованного контента: компактные индексы и отдельные пакеты курса, урока и упражнения. API отдаёт каталог и пакет курса по ID; ошибки API возвращаются в формате ProblemDetails, а контракт генерируется на `/openapi/v1.json`. Версионируй артефакты и загружай пакет по маршруту. Для уроков и статей выдавай индексируемый HTML. Редактор и runtime загружай лениво. Ориентир для стартового JS — 300 KiB gzip.

HTTP-обработчики каталога делегируют поиск курса `ICourseCatalog`; он использует `ICourseContentSource`, для которого web root является файловым адаптером. Application-ошибки преобразуются в HTTP-ответы только на API-границе.

## Целевые зависимости

Core не зависит от инфраструктуры. Application зависит от Core. Infrastructure реализует порты Application. API является
composition root. Frontend: pages → features → shared; инфраструктурные адаптеры подключаются через bootstrap. Не
дублировать бизнес-логику в API без реального сценария.

## Целевые контракты

ContentRepository: listCourses, getLesson, getExercise, search. ProgressRepository: completeLesson, recordAttempt,
saveDraft, export, import. Runner: initialize, run, check, cancel, dispose. Каждый асинхронный запрос имеет ID и
типизированный результат. Ошибки домена не смешивать с HTTP.

## Целевой поток решения

Загрузить условие → восстановить черновик → отправить код runner → получить диагностику/тесты → сохранить попытку →
атомарно начислить XP → обновить UI. Повторный ответ с тем же ID игнорируется.

## ADR

См. `Docs/ADR-NNN-*.md`. ADR-001 описывает browser runner, ADR-004 — разделение ASP.NET API и браузерного исполнения.
Архитектурные решения фиксировать до изменения границ компонентов.

[План работ](../Tasks_archive/ROADMAP.md) · [Публикация](17_DEPLOYMENT.md)
