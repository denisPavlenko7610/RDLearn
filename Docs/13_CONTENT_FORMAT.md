# Контракт контента v1

Источником структуры служат [JSON Schema](../content/schemas). Пакет использует JSON в UTF-8 и Markdown для текста уроков. ID стабильны, изменения содержания отражаются в `revision`. Миграции схемы фиксируются в ADR.

| Сущность | Пример из пакета C# Beginner |
| --- | --- |
| Курс | [course.json](../content/courses/csharp/basic/course.json) |
| Урок | [lesson.json](../content/courses/csharp/basic/cs-lesson-001/lesson.json) и [lesson.md](../content/courses/csharp/basic/cs-lesson-001/lesson.md) |
| Задание | [Схема задания](../content/schemas/exercise.schema.json). В v1 используется `ConsoleOutput` с полем `expectedStdout`. |

`npm run content:validate` проверяет схемы и связи текущего пакета, включая уникальность ID и slug, принадлежность к курсам и модулям, prerequisites без циклов и наличие файлов уроков. Подробности реализации зафиксированы в [ADR-003](ADR-003-content-schema-v1.md).

Загрузка по маршруту, индекс поиска и исключение черновиков из сборки относятся к будущему конвейеру публикации. Требования к Markdown, включая запрет произвольного HTML и безопасный рендеринг ссылок, относятся к этому конвейеру.
