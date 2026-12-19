# Аудит документации — предварительный
Проверены локальные исходники backlog и заголовки курсов, не реализация сайта. Канонический Verse — revised UE6; старый UEFN исключён.

Извлечено записей backlog: 2050; уникальных ID: 2050; пропуски: нет; дубликаты: нет. Метод: регулярное выражение по строкам задач, не упоминаниям в тексте.

| Курс | План | Уникальные ID в заголовках ### | Источник |
|---|---:|---:|---|
| C# Advanced | 60 | 60 | 30_CSHARP_ADVANCED.md |
| Unity | 120 | 120 | 33_UNITY_COURSE.md |
| Git | 40 | 40 | 36_GIT_COURSE.md |
| Game Math | 60 | 60 | 39_GAME_MATH_COURSE.md |
| Game Physics | 50 | 50 | 42_GAME_PHYSICS_COURSE.md |
| C# Patterns | 45 | 45 | 45_CSHARP_DESIGN_PATTERNS.md |
| Game Patterns | 60 | 60 | 48_GAME_PATTERNS_COURSE.md |
| Python | 70 | 70 | 51_PYTHON_COURSE.md |
| AI Agents | 80 | 80 | 54_AI_AGENTS_COURSE.md |
| C++ | 90 | 90 | 57_CPP_COURSE.md |
| Unreal | 100 | 100 | 60_UNREAL_COURSE.md |
| Verse UE6 | 40 | 40 | 63_VERSE_UE6_COURSE.md |
| React | 80 | 80 | 66_REACT_COURSE.md |
| ASP.NET | 90 | 90 | 69_ASPNET_COURSE.md |
| C# Algorithms | 70 | 70 | 72_ALGORITHMS_COURSE.md |
| Unity Shaders | 60 | 60 | 75_UNITY_SHADERS_COURSE.md |
| UI Toolkit | 50 | 50 | 78_UI_TOOLKIT_COURSE.md |
| JavaScript | 70 | 70 | 81_JAVASCRIPT_COURSE.md |
| TypeScript | 60 | 60 | 84_TYPESCRIPT_COURSE.md |

Сумма плана 19 пакетов: 1295 уроков, 2590 упражнений. С Beginner/Intermediate: 1365 уроков и 2730 упражнений по плану; не добавлять 5 Unity MVP повторно. Подсчёт заголовков зависит от формата Markdown; несовпадения требуют ручной сверки, не означают отсутствия урока.

## Открытые риски
- Реализация runner, безопасность, компиляция и движки не проверялись; нужны реальные отчёты.
- Verse UE6: VER-031–035 и VER-040 blocked до официальной среды; остальные требуют проверки синтаксиса.
- React пересекается с JS/TS, Advanced с Intermediate; использовать canonical статьи, сохранять ID.
- Бесплатный хостинг и ограничения требуют актуальной проверки.
- Спецификации упражнений не равны готовым тестам и эталонам.
- Статусы задач не подтверждены исходным кодом.
- Полный семантический аудит всех документов, лицензий и ссылок не выполнен.

Решение: документация пригодна для начала инвентаризации, не для утверждения готовности релиза.
