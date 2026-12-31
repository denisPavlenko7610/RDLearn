---
sessionId: session-261231-123654-qovo
---

# Findings

### Подтверждённые факты
- `Docs/STATUS.md` фиксирует, что в запуске от 2026-12-31 локальный published `runtimeconfig.json` указывал .NET Runtime `10.0.11`; E2E asset fingerprint `78090ff5e0b7` совпадал с публикацией, а Edge E2E повторял `StackOverflowException` до проверки сводки.
- Запись связывает переполнение со стеком Mono WASM interpreter: `System.Threading.Volatile.ReadBarrier` без intrinsic рекурсивно вызывает managed fallback. Упражнение `cs-ex-008` с `/` и `%` не названо источником сбоя; путь вызывается из Roslyn `5.13.0`.
- Официальный .NET 10.0.12 release включает backport [dotnet/runtime#130303](https://github.com/dotnet/runtime/pull/130303) исходного исправления [#124538](https://github.com/dotnet/runtime/pull/124538): Mono interpreter распознаёт `Volatile.ReadBarrier` и `WriteBarrier` и генерирует memory-barrier opcode вместо рекурсивного fallback.
- `global.json` закрепляет SDK `10.0.303`, а проект публикует отдельные console и web WASM editions. Версия SDK и desktop/shared runtime сами по себе не подтверждают версию опубликованного browser runtime.

### Неизвестное и ограничения текущей проверки
- В текущем дереве отсутствуют `obj/runner-dotnet/**/runtimeconfig.json` и сохранённые `test-results/**/browser-diagnostics*.json`; прежнее значение `10.0.11` подтверждается записью STATUS, но текущую публикацию повторно сверить без сборки нельзя.
- Сейчас соблюдено read-only ограничение: файлы не менялись, сборка и тесты не запускались, ПО не устанавливалось, ветка не переключалась, commit/push не выполнялись.
- Следующий проверяемый критерий: обе WASM-публикации должны использовать runtime `10.0.12` или новее с backport; прямые вызовы обоих barrier API в browser worker должны завершаться без переполнения стека.

# Technical Design

### Текущая реализация
- `src/RDLearn.Runner.Wasm/RDLearn.Runner.Wasm.csproj` — общий WebAssembly проект; параметр `Edition=web` формирует отдельную редакцию для серверных заданий.
- `apps/runner/package.json` в `build:dotnet` публикует обе редакции в `obj/runner-dotnet` и `obj/runner-dotnet-web`.
- `apps/runner/dotnet-assets.ts` раздаёт опубликованные файлы и строит hash-based URL; `apps/runner/src/workers/dotnet-runtime.ts` загружает .NET внутри worker, а `apps/runner/src/workers/csharp.ts` обслуживает C# запуск и восстановление после остановки runtime.
- `e2e/runner-protocol.spec.ts` уже проверяет C# Run/Check через iframe; `e2e/module-completion.spec.ts` содержит два C# end-to-end сценария и сохраняет браузерные diagnostics.

### Предлагаемые изменения
1. Установить фактическую версию browser runtime отдельно для обеих публикаций по их generated runtimeconfig. Если хотя бы одна ниже `10.0.12`, изменить закрепление SDK в `global.json` на уже доступный SDK, который публикует исправленный runtime; не устанавливать SDK и не добавлять ручной runtime override без необходимости. Если обе уже на `10.0.12+`, сохранить SDK pin и зафиксировать проверенный факт.
2. После `npm run build --workspace apps/runner` подтвердить, что обе публикации и рассчитанные `dotnet-assets.ts` адреса относятся к свежим исправленным assets, а не к закэшированной старой публикации. Не менять unrelated package versions, включая отдельные EF Core references, если проверка не покажет прямую необходимость.
3. Добавить в `e2e/runner-protocol.spec.ts` отдельный короткий C# WASM case, который вызывает полностью квалифицированные `System.Threading.Volatile.ReadBarrier()` и `WriteBarrier()`, затем пишет маркер. Проверить успешное выполнение, ожидаемый вывод и доступность runtime после запуска.
4. Обновить верхнюю запись `Docs/STATUS.md` по фактической версии обеих публикаций, результатам прямого regression case и двух существующих `module-completion` тестов; если проверку блокирует окружение, записать причину и оставить статус partial/blocked.

# Validation

### Проверки после разрешения на изменения
- `npm run build --workspace apps/runner`: сборка и публикация console и web editions; прочитать generated runtimeconfig обеих публикаций и подтвердить runtime `10.0.12+`.
- `npm run test:e2e -- e2e/runner-protocol.spec.ts`: новый сценарий с прямыми вызовами `ReadBarrier`/`WriteBarrier` должен вывести маркер и завершиться успешно в browser WASM worker.
- `npm run test:e2e -- e2e/module-completion.spec.ts`: оба исходных сценария должны дойти до проверок сводки; browser diagnostics не должны содержать `StackOverflowException`, закрытый worker или связанные failed requests.
- Записать в `Docs/STATUS.md` фактическую runtime-версию, команды и результаты, сохраняя исходные diagnostics/trace только если тестовый запуск их создаст.

# Delivery Steps

### ✓ Step 1: Publish both runner editions with the fixed Mono runtime
Обе опубликованные WASM-редакции используют .NET runtime 10.0.12 или новее с исправлением Mono barrier intrinsics.
- Проверить generated runtimeconfig в `obj/runner-dotnet` и `obj/runner-dotnet-web`; не подменять эту проверку версией SDK или desktop runtime.
- Если runtime ниже 10.0.12, обновить `global.json` до уже доступного SDK, публикующего исправленный runtime; ничего не устанавливать.
- Запустить `npm run build --workspace apps/runner` и подтвердить обновление обеих публикаций и их hash-based asset URLs.

### ✓ Step 2: Add the C# WASM regression and verify affected end-to-end flows
Прямые barrier-вызовы больше не переполняют стек, а существующие сценарии завершения C#-модуля проходят.
- В `e2e/runner-protocol.spec.ts` добавить C# WASM сценарий с `Volatile.ReadBarrier()` и `Volatile.WriteBarrier()` и проверкой маркера вывода/успешного результата.
- Запустить `npm run test:e2e -- e2e/runner-protocol.spec.ts` и `npm run test:e2e -- e2e/module-completion.spec.ts`.
- Проверить браузерные diagnostics на исходный StackOverflow, аварийное закрытие worker и ошибки загрузки runtime.
- Обновить запись в `Docs/STATUS.md` измеренной runtime-версией и результатами; зафиксировать причину, если проверку блокирует окружение.