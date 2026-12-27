# Граф зависимостей
Обязательные связи ниже — предлагаемая политика маршрутов, не жёсткая блокировка просмотра. Диагностика позволяет пропустить освоенные темы. Git рекомендуется всем. Для Unity Shaders дополнительно полезна тригонометрия; для AI — основы статистики; для Unreal — Git и игровая математика. Verse: основы независимы, интеграция UE6 заблокирована до подтверждения инструментов.

| Курс | Вход | Уроков |
|---|---|---:|
| beginner | нет | 20 |
| intermediate | beginner | 50 |
| adv — C# Advanced | intermediate | 60 |
| unity — Unity | beginner | 120 |
| git — Git | нет | 40 |
| math — Game Math | нет | 60 |
| physics — Game Physics | math | 50 |
| patterns — C# Patterns | intermediate | 45 |
| gamepatterns — Game Patterns | patterns, unity | 60 |
| python — Python | нет | 70 |
| ai — AI Agents | python | 80 |
| cpp — C++ | нет | 90 |
| unreal — Unreal | cpp | 100 |
| verse — Verse UE6 | нет | 40 |
| react — React | js, ts | 80 |
| aspnet — ASP.NET | intermediate | 90 |
| algorithms — C# Algorithms | beginner | 70 |
| shaders — Unity Shaders | unity, math | 60 |
| uitoolkit — UI Toolkit | unity | 50 |
| js — JavaScript | нет | 70 |
| ts — TypeScript | js | 60 |

```mermaid
graph TD
 beginner --> intermediate
 intermediate --> adv
 beginner --> unity
 math --> physics
 intermediate --> patterns
 patterns --> gamepatterns
 unity --> gamepatterns
 python --> ai
 cpp --> unreal
 js --> react
 ts --> react
 intermediate --> aspnet
 beginner --> algorithms
 unity --> shaders
 math --> shaders
 unity --> uitoolkit
 js --> ts
```

Проверка CI: все вершины существуют, топологическая сортировка охватывает все вершины; ссылки на уроки проверяются отдельно. Общий курс включается в несколько направлений по одному ID. Для общей темы указываем исходный урок или статью и сохраняем существующие ID. Порядок использования описан в [маршрутах](90_LEARNING_PATHS.md#общие-курсы-и-темы).
