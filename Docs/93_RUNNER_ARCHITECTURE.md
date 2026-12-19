# Проект многоязычного runner

Таблица описывает кандидатов для языковых сред и проект общего протокола. Принятый C# runtime описан
в [ADR-001](ADR-001-browser-runner.md), его действующий протокол — в [спецификации C# runner](15_CODE_RUNNER.md).

| Язык/среда                   | Основной кандидат                                        | Fallback                   |
|------------------------------|----------------------------------------------------------|----------------------------|
| C#                           | Roslyn/.NET WASM, Worker, проверка динамической загрузки | локальный dotnet           |
| Python                       | Pyodide в изолированной среде                            | локальный CPython          |
| JS                           | отдельный origin, sandbox и Worker для чистых задач      | Node/browser local         |
| TS                           | Compiler API с полной диагностикой, затем JS runner      | tsc + локальные тесты      |
| C++                          | spike компиляции WASM; не обещать поддержку STL заранее  | CMake + локальный compiler |
| Unity/Unreal/HLSL/UI Toolkit | локальный редактор, чек-лист и тесты                     | шаблон проекта             |
| Verse                        | теория/трассировка до подтверждённого компилятора        | blocked для UE6 API        |
| ASP.NET/AI                   | локальные fixtures, mock HTTP/tools                      | локальный SDK              |

## Протокол

RunRequest: runId, exerciseId, revision, language, mode, source, limits, fixtureVersion. RunResult: runId, status,
diagnostics, stdout, stderr, tests, durationMs, truncated. Статусы: passed, failed, compile_error, runtime_error,
timeout, cancelled, unsupported, infrastructure_error. Ошибка инфраструктуры не считается ошибкой ученика. Версии runner
и тестов записывать в отчёт. Проверка типов TS — полноценный Program/diagnostics, не transpileModule; негативные тесты
проверяют ожидаемую диагностику.

## Граница доверия

Основной origin хранит прогресс; недоверенный код не получает доступ к нему, cookies, токенам, DOM или сети. Отдельный
origin без секретов, ограничивающая CSP, sandbox без сочетания allow-scripts и allow-same-origin для недоверенного
iframe на origin приложения. Проверять source/origin и схему сообщений; для opaque origin использовать выделенный
MessageChannel и nonce, не доверять строке null. Worker — механизм отмены, не самостоятельная security boundary.
Ограничить stdout, размер кода, число запусков, время и память насколько позволяет браузер; жёсткий memory cap не
гарантировать. При невозможности доказать приемлемую изоляцию отключить выполнение и предложить локальную практику. Не
запускать произвольный код на сервере.

## Приёмка spike

Hello World, методы, коллекции, диагностика, бесконечный цикл, отмена, повторный запуск, попытки доступа к
storage/network, flood сообщений, превышение вывода, cold/warm start, размер файлов, мобильный браузер. Фиксировать
реальные измерения и ограничения; не выдавать симуляцию за компилятор. Lazy loading, cache версий, отсутствие
обязательной загрузки всех runtime.