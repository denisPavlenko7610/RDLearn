# Контракт контента v1
JSON UTF-8, Markdown без произвольного HTML. ID неизменяемы, slug уникален в пределах locale и типа. Схемы JSON Schema проверяются CLI. Пример — проект контракта, не готовая реализация.
```json
{"schemaVersion":1,"id":"cs-lesson-001","slug":"first-output","locale":"ru","revision":1,"status":"published","title":"Первый вывод","courseId":"csharp-basic","moduleId":"awakening","order":1,"prerequisites":[],"tags":["console"],"body":"first-output.md","exerciseIds":["cs-ex-001"]}
```
```json
{"schemaVersion":1,"id":"cs-ex-001","locale":"ru","revision":1,"language":"csharp","kind":"ConsoleOutput","title":"Терминал","statement":"Выведи READY одной строкой.","starterCode":"// Напиши код","tests":[{"id":"output","expectedStdout":"READY\n"}],"hints":["Используй Console.WriteLine"],"solution":"Console.WriteLine(\"READY\");","difficulty":"easy"}
```
Валидировать ссылки, порядок, циклы prerequisites, отсутствие дубликатов, обязательные поля, пути без traversal, поддерживаемые типы задач. Решения доступны в статических файлах. Индекс поиска генерируется отдельно; контент загружается по запросу. Миграции схемы документируются. Черновики исключать из публичной сборки.

## Реализация RDLearn

Схемы курса, урока и задания v1 находятся в `content/schemas/`. Запусти `npm run content:validate`, чтобы проверить текущий draft-пакет `content/courses/csharp/basic`: JSON Schema, уникальные ID/slug/module, связи курса/модуля/уроков/заданий, prerequisites без циклов и существование Markdown body. `npm run content:verify-dotnet` компилирует и запускает 40 эталонов в локальных проектах .NET 10; `npm run content:verify-wasm` проверяет эталоны production runner Worker в Edge и отклонение неправильного ответа по каждому заданию. Отчёты: `Docs/CF-202_DOTNET_REPORT.md`, `Docs/CF-203_WASM_REPORT.md` и `Docs/CF-204_NEGATIVE_REPORT.md`.
