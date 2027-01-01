# Программы .NET, Fullstack .NET и Unity

Статус: спецификация (CF-3430), 28.12.2026. Уточняет [направления](90_DIRECTION_PLAN.md) по
[контракту](ADR-017-direction-progress.md). Порядок и обязательность курсов записаны в манифестах
[content/tracks](../content/tracks); здесь — откуда берутся уроки и чего не хватает.

«Есть» значит, что уроки написаны (могут оставаться в `review`); «программа» — расписаны темы, уроков нет;
«нет» — нет и программы.

## Курсы

| `courseId`           | Состояние | Источник тем                            | Карточки         |
|----------------------|-----------|-----------------------------------------|------------------|
| `csharp-basic`       | есть      | [C#](08_CSHARP_COURSE.md)               | CF-3406, CF-3408 |
| `csharp-junior`      | есть      | [уровни тем](29_TOPIC_LEVELS.md)        | готово           |
| `csharp-intermediate` | есть     | [INT-001–050](24_CSHARP_INTERMEDIATE.md) | готово          |
| `command-line`       | программа | [CLI-001–015](../content/courses/foundations/87_FOUNDATIONS_COURSES.md) | CF-3440, CF-3442 |
| `os-basics`          | программа | [OSB-001–010](../content/courses/foundations/87_FOUNDATIONS_COURSES.md) | CF-3443 |
| `network-basics`     | программа | [NET-001–015](../content/courses/foundations/87_FOUNDATIONS_COURSES.md) | CF-3444 |
| `git`                | программа | [GIT-L001–040](../content/courses/git/36_GIT_COURSE.md) | CF-3159–CF-3166 |
| `sql-basics`         | программа | шесть уроков CF-3109–CF-3114            | CF-3108–CF-3115  |
| `aspnet-core`        | есть      | [ASP-001–090](../content/courses/aspnet/69_ASPNET_COURSE.md) | CF-3167–CF-3185 |
| `html-css`           | программа | [WEB-001–010](../content/courses/react/66_REACT_COURSE.md) | CF-3308–CF-3310 |
| `javascript`         | программа | [JS](../content/courses/javascript/81_JAVASCRIPT_COURSE.md) | CF-3281–CF-3295 |
| `typescript`         | программа | [TS](../content/courses/typescript/84_TYPESCRIPT_COURSE.md) | CF-3296–CF-3307 |
| `react`              | программа | [WEB-041–080](../content/courses/react/66_REACT_COURSE.md) | CF-3317–CF-3324 |
| `api-integration`    | есть      | `fs-lesson-001`…`016`                   | готово           |
| `game-math`          | программа | [GM](../content/courses/game-math/39_GAME_MATH_COURSE.md) | CF-3247–CF-3258 |
| `unity-core`         | программа | [unity-001–120](../content/courses/unity/33_UNITY_COURSE.md) | CF-3222–CF-3246 |
| `game-physics`       | программа | [GP](../content/courses/game-physics/42_GAME_PHYSICS_COURSE.md) | CF-3259–CF-3268 |
| `csharp-patterns`    | программа | [DP](../content/courses/design-patterns/45_CSHARP_DESIGN_PATTERNS.md) | CF-3199–CF-3207 |
| `csharp-advanced`    | программа | [ADV](../content/courses/csharp/advanced/30_CSHARP_ADVANCED.md) | CF-3186–CF-3198 |
| `game-patterns`      | программа | [GA](../content/courses/game-patterns/48_GAME_PATTERNS_COURSE.md) | CF-3269–CF-3280 |
| `unity-ui-toolkit`   | программа | [UIT](../content/courses/unity-ui-toolkit/78_UI_TOOLKIT_COURSE.md) | CF-3338–CF-3348 |
| `unity-shaders`      | программа | [шейдеры](../content/courses/unity-shaders/75_UNITY_SHADERS_COURSE.md) | CF-3325–CF-3337 |
| `unity-networking`   | нет       | —                                       | CF-3448          |

## Направления

Общее начало: C# «Основы», «Уверенный код» и «Глубокое понимание»; командная строка, затем Git.

| Направление | Дальше обязательно                                                        | Дополнительно                               | Итоговый проект |
|-------------|---------------------------------------------------------------------------|---------------------------------------------|-----------------|
| Backend .NET | SQL, сети и HTTP, ОС, ASP.NET Core                                       | паттерны C#, C# Advanced                    | Horizon Hub (ASP-089–090) |
| Fullstack .NET | всё обязательное из Backend .NET, HTML/CSS, JavaScript, TypeScript, React, связка клиента и API | паттерны C#, C# Advanced | проект `api-integration` |
| Unity       | игровая математика, Unity, игровая физика                                 | игровые паттерны, паттерны C#, UI Toolkit, шейдеры, сетевые игры | unity-120 |

## Решения

JavaScript проверяется в QuickJS (CF-3662), DOM — в просмотре CF-3664, TypeScript — компилятором CF-3665, React — через JSX и проверку интерфейса CF-3666.

- **SQL — отдельный курс `sql-basics`** перед ASP.NET Core: он нужен и Python. Уроки ASP-021–025 не повторяют
  теорию, а применяют её из C# (CF-3172).
- **Тестирование и развёртывание не выделяются в курсы:** это INT-041–044, ASP-076–085 и NET-015. Архитектура и
  производительность — дополнительные курсы; доступность и безопасность — уроки внутри WEB и ASP.
- **React без повторов:** `html-css` — WEB-001–010, `react` — WEB-041–080. WEB-011–040 не пишутся, их заменяют курсы
  JavaScript и TypeScript; CF-3311–CF-3316 закрыты как замещённые.
- **Unity открывается после C# «Основы» и Git**, а не после всех трёх уровней: там уже есть классы, интерфейсы и
  коллекции, а [карта маршрутов](90_LEARNING_PATHS.md) ставит Unity раньше Intermediate. Остальные уровни C#
  остаются обязательными для завершения направления.
- **Физика считается один раз:** формулы и понятия — `game-physics`, в модуле Unity «Физика» (unity-051–060) только
  настройка и проверка компонентов.

## Пробелы

| Пробел | Что делать |
|--------|------------|
| ASP-086–087 требуют писать клиент React и Unity внутри обязательного курса Backend .NET | клиент в этих уроках даётся готовым, писать его учит `api-integration` |
| Нет программы сетевых игр | CF-3448 |
| Пять уроков Unity для MVP (CF-134–CF-138) и unity-001–120 нумеруют одни темы по-разному | CF-3222 связывает их до образца |
| Git, SQL, ASP.NET, веб и Unity не имеют уровней выше основ | CF-3432 |
| Для Unity уточнить проверку заданий | CF-3222 |
