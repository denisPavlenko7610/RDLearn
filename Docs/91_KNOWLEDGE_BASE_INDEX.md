# Независимая база знаний
Статья отвечает на конкретный вопрос, не требует прохождения урока, не содержит сюжет и не начисляет обязательный прогресс. Один canonical ID на понятие и версионную ветку, ссылки из всех курсов. Поиск по русским и английским терминам, алиасам, тегам и коду.

| Раздел | Стартовые темы |
|---|---|
| C#/.NET | типы, nullable, LINQ, async, GC, generics, exceptions, collections |
| Unity | lifecycle, сцены, компоненты, input, physics, assets, serialization |
| Git | commit, branch, merge, rebase, reset, restore, conflict |
| Math/Physics | векторы, dot, углы, lerp, силы, импульс, столкновения |
| Architecture | SOLID, DI, FSM, ECS, Observer, Command, save migration |
| Algorithms | Big O, sorting, hash, tree, graph, A*, DP |
| Python/AI | typing, asyncio, embeddings, RAG, tools, MCP, eval, injection |
| C++/Unreal | RAII, move, STL, UObject, reflection, Gameplay Framework |
| Verse | failure, effects, concurrency; UE6 API только после проверки |
| Web | JS scope, event loop, TS narrowing, React hooks, HTTP, CORS |
| Backend | DI, EF Core, SQL, auth, transactions, SignalR |
| Rendering/UI | URP, HLSL, UV, PBR, UXML, USS, binding, virtualization |

Статья задаёт `relatedIds` для связей с существующими статьями и уроками; `npm run content:validate` проверяет разрешение этих ссылок. Черновые статьи и их связи не попадают в опубликованный поисковый индекс.

MVP: 15 статей, выбранных по зависимостям первых уроков. Шаблон: определение → когда применять → минимальный пример → ошибки → версия/источники → связанные статьи и уроки. Метаданные: id, slug, locale, revision, status, tags, aliases, optional prerequisites, relatedIds, verifiedVersion, sourceLinks. Prerequisites указывают на существующие статьи и не образуют циклов; `relatedIds` связывают статьи и уроки. Не копировать Metanit или JavaRush. Индекс статей генерируется ContentTool; проверять уникальность slug, битые ссылки и исключение draft. Сейчас `/content/search-index.json` содержит текст и теги доступных preview-курса, урока и упражнений; статей в опубликованном наборе пока нет, поэтому их aliases и связи ещё не индексируются. Поиск: локальный индекс, ленивые разделы, точное совпадение термина выше полнотекстового.
