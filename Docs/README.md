# Документация RDLearn

Начни с [Tasks](Tasks.md) — единый реестр всех CF-задач и дорожная карта.
Для контекста открывай только нужную спецификацию.

| Область                   | Куда идти |
| ------------------------- | --------- |
| Продукт и границы выпуска | [GDD](01_GDD.md) |
| Как курс ведёт и поддерживает ученика | [Опыт ученика](02_LEARNING_EXPERIENCE.md) |
| Задачи и roadmap          | [Tasks](Tasks.md) |
| Почему и как меняется обучение | [Аудит обучения](LEARNING_AUDIT.md) |
| Как выполнять задачи (для агента) | [Карточки](AGENT_TASKS.md) · [Уроки 10–20](AGENT_TASKS_LESSONS.md) · [Ведущий курс и история](AGENT_TASKS_JOURNEY.md) · [Посещаемость и доход](AGENT_TASKS_GROWTH.md) |
| Что осталось до релиза    | [План завершения разработки](COMPLETION_PLAN.md) |
| Посетители и доход        | [Итоги по месяцам](METRICS.md) |
| Запуск, проверки и релиз  | [README](../README.md) · [Тестирование](16_TESTING.md) · [Публикация](17_DEPLOYMENT.md) · [Качество релиза](28_RELEASE_QUALITY.md) |
| Интерфейс и данные        | [UI/UX](05_UI_UX.md) · [Тексты](06_SITE_TEXTS.md) · [Прогресс](14_PROGRESSION.md) · [Уровни тем](29_TOPIC_LEVELS.md) |
| Архитектура               | [Обзор](04_ARCHITECTURE.md) · [Runner](15_CODE_RUNNER.md) · [Runner v2](23_RUNNER_V2.md) · [Языки](93_RUNNER_ARCHITECTURE.md) · [ADR-016: повторный ввод](ADR-016-interactive-replay.md) |
| Подготовка контента       | [Схема](13_CONTENT_FORMAT.md) · [Стандарт](18_CONTENT_GUIDELINES.md) · [Версии](19_VERSIONS.md) · [Форматы заданий](12_EXERCISES.md) · [Пакет C#](21_CONTENT_INTEGRATION.md) |
| Учебные маршруты          | [Зависимости курсов](88_COURSE_DEPENDENCY_GRAPH.md) · [Маршруты](90_LEARNING_PATHS.md) · [Карта навыков](95_SKILL_MAP.md) · [Программы](../content/courses) · [Проекты и оценивание](27_PROJECTS_AND_ASSESSMENT.md) |
| Справочник                | [Темы MVP](11_KNOWLEDGE_BASE.md) · [Поиск и версии](25_KNOWLEDGE_V2.md) · [Темы других курсов](91_KNOWLEDGE_BASE_INDEX.md) |
| Сюжет                     | [Канон «Ночной смены „Горизонта“»](07_STORY.md) · [Источники фактов](COMPANION_FACTS.md) · [Программы для героев](94_CHARACTER_PROGRAMS.md) |
| Факты и принятые решения  | [STATUS](STATUS.md) · [Архив статусов](STATUS_ARCHIVE.md) · [Аудит](AUDIT.md) · ADR-001–010, [011](ADR-011-visual-simulation.md), [012](ADR-012-static-hosting.md), [013](ADR-013-audience-and-income.md), [014](ADR-014-python-runner.md), [015](ADR-015-paid-senior-level.md), [016](ADR-016-interactive-replay.md), [017](ADR-017-direction-progress.md), [018](ADR-018-course-levels.md), [019](ADR-019-visit-counter.md), [020](ADR-020-familiar-language.md), [021](ADR-021-terminal-simulator.md), [022](ADR-022-godot-local-practice.md), [023](ADR-023-lua-runner.md), [024](ADR-024-own-dotnet-runner.md), [025](ADR-025-javascript-sql-runners.md), [026](ADR-026-web-page-preview.md), [027](ADR-027-live-page.md), [028](ADR-028-aspnet-runner.md), [029](ADR-029-entity-framework.md), [030](ADR-030-postgresql-runner.md), [031](ADR-031-node-runner.md), [032](ADR-032-cpp-runner.md), [033](ADR-033-unreal-model.md), [034](ADR-034-fastapi-runner.md), [035](ADR-035-pandas-runner.md), [036](ADR-036-playwright-runner.md), [037](ADR-037-firestore-quota.md), [038](ADR-038-job-demand-with-applications.md), [039](ADR-039-intergalactic-station-canon.md) |

[Карта вопросов собеседований по C#](CF-3512-csharp-interviews.md) охватывает четыре уровня курса.
[Карта вопросов по Python](CF-3517-python-interviews.md) включает основной курс, Web и анализ данных.
[Карта вопросов по AI и ML](CF-3518-ai-ml-interviews.md) связывает темы с уроками, проектом и подготовкой к собеседованию.
[Вопросы по введению, командной строке и Computer Science](CF-3519-foundations-interviews.md) связаны с уроками и плановыми темами.

Тематические планы отдельных курсов: [C#](08_CSHARP_COURSE.md) и [Unity](09_UNITY_COURSE.md). Учебные материалы хранятся в [content](../content), состав курсов — в их манифестах. Опубликованность определяется данными и проверками; история работы — в [STATUS](STATUS.md). [Пример урока](20_SAMPLE_LESSON.md) служит материалом для чтения.

## Исторические и отложенные материалы

Эти документы не задают требования текущего релиза: [исторический аудит проекта](96_FINAL_PROJECT_AUDIT.md), [библия мира](98_HORIZON_STORY_BIBLE.md), [Stone Automation](99_STONE_AUTOMATION_GDD.md) и [Narrative RPG](100_HORIZON_NARRATIVE_RPG.md). Отчёты CF-202–205 находятся в [архиве статусов](STATUS_ARCHIVE.md#cf-200--аудит-реализации-cf-001199).
