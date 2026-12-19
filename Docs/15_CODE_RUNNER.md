# Runner — техническая спецификация
## Spike P0
Roslyn + .NET browser runtime: компиляция IL и исполнение проверить экспериментально. Не утверждать поддержку до проверки. Python позже. UnityEngine не поддерживается.
## Протокол
Запрос: requestId, language, action, source, stdin, testSpec, timeoutMs. Ответ: requestId, status, stdout, stderr, diagnostics, testResults, durationMs. Диагностика: severity, code, message, line, column. Статусы: success, compileError, runtimeError, timeout, cancelled, unavailable, testFailed.
## Изоляция
Отдельный origin и sandboxed iframe/worker; проверить реальную совместимость CSP, WASM и загрузки runtime. Проверять origin/source и схему сообщений, использовать конкретный targetOrigin там, где применимо. Не передавать токены, прогресс или секреты. Запретить ненужные сетевые запросы. Worker сам по себе не security sandbox.
## Предварительные лимиты
64 KiB исходника, 64 KiB вывода, 20 тестов, 5 секунд исполнения после инициализации; отдельный лимит загрузки и компиляции. Подстроить по замерам. Таймаут через terminate и пересоздание worker. Ограничение памяти не гарантировано. Проверить повторные запуски и очистку состояния.
## Приёмка
Hello World, Add(20,22), диагностика строки, исключение, бесконечный цикл, переполнение вывода, отсутствие сети, попытка доступа к данным основного origin, поддельное сообщение. При провале spike — ADR с вариантами, не подменять компилятор имитацией.
