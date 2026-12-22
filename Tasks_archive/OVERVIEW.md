# RDLearn — Обзор задач и roadmap

## Дорожная карта

| Этап | Зависит от | Задачи и выход |
|---|---|---|
| **A. Первый урок** | Технический фундамент | CF-013, 015, 023–026, 041, 044, 047, 054–060, 082–083, 090, 143–145, 2211. Один учебный набор в preview, каталог и один урок с упражнением в основном и статическом профилях. Прямой URL, диагностика и восстановление данных после reload. |
| **B. Учебный MVP** | A | Остальные CF-013–139, CF-182, 201–206, 255, 2212. Выпуск 20 уроков C#, 40 задач, 15 статей и 5 Unity-уроков. Навигация, поиск, практика, playground, закладки, настройки, проекты автора, экспорт и восстановление прогресса. |
| **C. Публичный MVP** | A + B, два публичных HTTPS-origin | CF-009, 011, 140–148, 149–166, 193–194, 207–209, 219–222, 225–229, 2213. CI, проверки runner, страницы и API, мобильный и клавиатурный сценарии, локальный и публичный smoke, проверенный откат. |
| **D. Два полных маршрута** | C | CF-173–180, 210–229, 230–244, 245–254, 275–300, 326–670, 1461–1660, 2214. Backend .NET и Unity от C# Beginner до самостоятельного проекта. Intermediate, Git и Unity по модулю, затем SQL/ASP.NET, Advanced, математика, алгоритмы и проекты по учебным зависимостям. |
| **E. Справочник** | После C, параллельно D | CF-255–274, 301–325, 1991–2010, 2215. Ключевые темы двух маршрутов покрыты самостоятельными индексируемыми статьями с рабочими примерами, версиями и связями с уроками. Поиск проверен по алиасам и API. |
| **F. Полноценный релиз** | D + E | CF-1981–1990, 2011–2050, 2216–2217. Проверить сценарии учеников и читателей справочника. Выпустить поддерживаемые курсы с покрытием, инструкциями, известными ограничениями и циклом обработки обратной связи. |

## Расширения

- **Python** (CF-167–172, 881–970), затем **AI Agents** (971–1070). До публикации подтвердить среду исполнения или дать локальную практику.
- **JavaScript → TypeScript → React** (CF-1811–1980, 1361–1460, 195). Fullstack объединяет Frontend с Backend .NET.
- **Углублённый GameDev** (CF-671–880, 1661–1810). C++ → Unreal (1071–1300, 196). Verse (1301–1360) по подтверждённым возможностям инструментария.
- **Локализация и PWA** (CF-183–186), дополнительные визуальные форматы и авторские инструменты (CF-181, 197–198). Синхронизация, аккаунты и opt-in аналитика (CF-187–192, 199) после оценки потребности, бюджета и приватности.
- **Stone Automation** (CF-2051–2150) и **Narrative RPG** (CF-2151–2210) после устойчивого учебного цикла и CF-2218.

## Индекс задач по CF-ID

### Платформа

| ID | Раздел | Файл |
|---|---|---|
| CF-001–012 | Технический фундамент | [foundation.md](foundation.md) |
| CF-013–036 | Интерфейс и маршруты | [web.md](web.md) |
| CF-037–053 | Контентная платформа, поиск и SEO | [content-platform.md](content-platform.md) |
| CF-054–073 | Локальный прогресс | [progress.md](progress.md) |
| CF-074–095 | Runner и редактор | [runner.md](runner.md) |
| CF-096–118 | C# Beginner | [csharp-beginner.md](csharp-beginner.md) |
| CF-119–139 | Справочник и Unity для MVP | [knowledge-unity.md](knowledge-unity.md) |
| CF-140–166 | ASP.NET Core и публикация | [api-release.md](api-release.md) |
| CF-167–199 | Расширения платформы | [extensions.md](extensions.md) |
| CF-200–209 | Готовность MVP | [mvp-verification.md](mvp-verification.md) |
| CF-210–229 | Runner v2 | [runner-v2.md](runner-v2.md) |
| CF-230–244 | Инструменты автора | [authoring.md](authoring.md) |
| CF-245–254 | C# Intermediate | [csharp-intermediate.md](csharp-intermediate.md) |
| CF-255–274 | Справочник v2 | [knowledge-v2.md](knowledge-v2.md) |
| CF-275–290 | Unity и GameDev | [unity-practice.md](unity-practice.md) |
| CF-291–300 | Проекты и оценивание | [assessments.md](assessments.md) |
| CF-301–325 | Доступность и надёжность | [quality-v2.md](quality-v2.md) |

### Курсы

| ID | Раздел | Файл |
|---|---|---|
| CF-326–395 | C# Advanced | [course-csharp-advanced.md](course-csharp-advanced.md) |
| CF-396–535 | Unity | [course-unity.md](course-unity.md) |
| CF-536–590 | Git | [course-git.md](course-git.md) |
| CF-591–670 | Игровая математика | [course-game-math.md](course-game-math.md) |
| CF-671–740 | Игровая физика | [course-game-physics.md](course-game-physics.md) |
| CF-741–800 | Паттерны C# | [course-design-patterns.md](course-design-patterns.md) |
| CF-801–880 | Игровые паттерны | [course-game-patterns.md](course-game-patterns.md) |
| CF-881–970 | Python | [course-python.md](course-python.md) |
| CF-971–1070 | AI Agents | [course-ai-agents.md](course-ai-agents.md) |
| CF-1071–1180 | C++ | [course-cpp.md](course-cpp.md) |
| CF-1181–1300 | Unreal | [course-unreal.md](course-unreal.md) |
| CF-1301–1360 | Verse | [course-verse.md](course-verse.md) |
| CF-1361–1460 | React | [course-react.md](course-react.md) |
| CF-1461–1570 | ASP.NET Core (курс) | [course-aspnet.md](course-aspnet.md) |
| CF-1571–1660 | Алгоритмы | [course-algorithms.md](course-algorithms.md) |
| CF-1661–1740 | Unity Shaders | [course-unity-shaders.md](course-unity-shaders.md) |
| CF-1741–1810 | UI Toolkit | [course-unity-ui-toolkit.md](course-unity-ui-toolkit.md) |
| CF-1811–1900 | JavaScript | [course-javascript.md](course-javascript.md) |
| CF-1901–1980 | TypeScript | [course-typescript.md](course-typescript.md) |

### Интеграция и расширения

| ID | Раздел | Файл |
|---|---|---|
| CF-1981–2050 | Интеграция курсов | [integration.md](integration.md) |
| CF-2051–2150 | Stone Automation | [stone-automation.md](stone-automation.md) |
| CF-2151–2210 | Narrative RPG | [narrative-rpg.md](narrative-rpg.md) |
| CF-2211–2218 | Недостающие задачи выпуска и роста | [release-gaps.md](release-gaps.md) |

## Статусы

- **done** — проверенный критерий, есть доказательство в [Docs/STATUS.md](../Docs/STATUS.md)
- **partial** — проверена часть либо есть реализация
- **blocked** — указана недостающая зависимость
- *(без статуса)* — открыта, выполнение не подтверждено

## Связанные документы

- [GDD](../Docs/01_GDD.md) — дизайн продукта
- [STATUS](../Docs/STATUS.md) — фактические результаты и блокеры
- [Архитектура](../Docs/04_ARCHITECTURE.md) — техническая основа
- [Контент v1](../Docs/13_CONTENT_FORMAT.md) — формат учебного контента
- [Runner](../Docs/15_CODE_RUNNER.md) — браузерный C# runner
