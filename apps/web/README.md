# RDLearn Web

React/TypeScript-интерфейс браузерной лаборатории C#. Редактор передаёт исходник в iframe runner на отдельном origin. Runner выполняет C# в .NET WebAssembly, а интерфейс показывает вывод, диагностику Roslyn и результаты тестов.

Запускай команды из корня репозитория.

- `npm run dev` запускает web, runner и ASP.NET Core API.
- `npm run build` собирает оба статических приложения.
- `npm --workspace apps/web run lint` проверяет web через Oxlint.
- `npm --workspace apps/web run format:check` проверяет единый стиль исходников и тестов; `format` применяет его.

Адрес runner для production задаётся на этапе сборки через `VITE_RUNNER_ORIGIN`. См. [инструкцию по размещению](../../Docs/17_DEPLOYMENT.md) и [корневой README](../../README.md).
