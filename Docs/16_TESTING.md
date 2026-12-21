# Стратегия тестирования

## Команды из корня репозитория

| Проверка                                                                                | Команда                                            |
| --------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Реестр задач и внутренние ссылки                                                        | `node tools/docs/validate.mjs`                     |
| Установка по корневому lockfile                                                         | `npm ci`                                           |
| TypeScript и production-сборка                                                          | `npm run build`                                    |
| Линтер React-приложения                                                                 | `npm --workspace apps/web run lint`                |
| Форматирование web-кода и тестов                                                        | `npm --workspace apps/web run format:check`        |
| IndexedDB и репозитории прогресса                                                       | `npm --workspace apps/web run test:progress`       |
| Схемы и связи чернового пакета                                                          | `npm run content:validate`                         |
| .NET solution                                                                           | `dotnet build RDLearn.sln --configuration Release` |
| ASP.NET Core integration tests                                                          | `dotnet test RDLearn.sln --configuration Release`  |
| Эталоны и границы на .NET 10                                                            | `npm run content:verify-dotnet`                    |
| Эталоны, неверные ответы, границы, stdin, координаты диагностики и лимиты вывода в WASM | `npm run content:verify-wasm`                      |
| Monaco, C#-подсветка, ввод и lazy-load в production Edge                                | `npm run web:verify-editor`                        |
| Адаптивность страниц, сохранение прогресса и переход по закладке в production Edge      | `npm run web:verify-responsive`                    |
| Зависимости                                                                             | `npm audit`                                        |

Проверка WASM читает отчёт CF-202, поэтому при изменении эталонов сначала запусти .NET-проверку. Обе команды обновляют
отчёты CF-202–205 в `Docs/`. Для ручного production smoke
используй [инструкцию по размещению](17_DEPLOYMENT.md#локальная-проверка-production).
`web:verify-editor` запускается после `npm run build --workspace apps/web`; требуется Microsoft Edge (или путь через
`RDLEARN_EDGE_PATH`). Проверка подтверждает, что главная не загружает Monaco, а `/playground` отображает и принимает ввод.
`web:verify-responsive` также запускается после production-сборки и в Edge проверяет отсутствие горизонтального overflow
на основных маршрутах при viewport 360, 768 и 1440 px; затем проверяет сохранение прогресса и закладки в IndexedDB после
перезагрузки, а также переход по ссылке с `/bookmarks` к опубликованному уроку.

## Целевое покрытие

Unit: расчёт XP, merge, нормализация вывода, фильтры, контент, переход редактора к диагностике. Integration: IndexedDB транзакции,
миграции, API, runner protocol. E2E Playwright: открыть курс, решить задачу, перезагрузить, проверить прогресс, экспортировать, импортировать,
сменить тему, открыть статью по прямой ссылке.
Матрица: Chromium, Firefox, WebKit; desktop/mobile; slow network, offline после загрузки (если поддерживается), пустое
хранилище, отказ записи. Реальный runtime тестировать отдельно от mock. Контент: все эталоны проходят тесты, заведомо
неверные решения не проходят. Accessibility: клавиатура, focus, контраст, aria-live.
Release gate: build, lint, typecheck, unit, integration, e2e smoke, content validation, размер артефактов. Непроверенное
помечать явно. Не отключать тест ради зелёной сборки.

## Регрессия CF-209 — C# в dev-режиме

1. Выполни `npm ci` и `npm run dev` из корня репозитория. После старта API проверь `http://127.0.0.1:5180/api/v1/health`
   и `http://127.0.0.1:5173/api/v1/health`. Оба адреса должны вернуть HTTP 200 и `status: "ok"`.
2. Открой `http://127.0.0.1:5173` в чистом профиле браузера. После состояния «Runner готов» нажми «Проверить» с исходным
   кодом. Ожидаются 6/6 успешных тестов.
3. Замени метод на `public static int Add(int left, int right) { while (true) {} }`. Нажми «Запустить», затем
   «Остановить». Ожидается статус `cancelled`. Нажми «Сбросить» и отмени подтверждение: изменённый код должен сохраниться.
   Повтори сброс, подтверди его и нажми «Проверить». Ожидаются 6/6 успешных тестов.
4. Повтори запуск с бесконечным циклом и дождись штатного таймаута в 30 секунд. Ожидается статус `timeout`. Сбрось
   исходник, подтверди сброс и снова проверь 6/6.

## Сквозная проверка CF-2211

1. Собери оба приложения и запусти статический production preview по [инструкции](17_DEPLOYMENT.md#локальная-проверка-production). Проверь сценарий ниже в чистом браузерном профиле.
2. Для ASP.NET-профиля используй те же origin и `npm run publish:api`. Останови Vite preview сайта. Из `src/RDLearn.Api/bin/Release/net10.0/publish` запусти `dotnet RDLearn.Api.dll --urls http://127.0.0.1:4173`. Runner preview оставь на прежнем origin. Повтори сценарий в новом профиле.
3. Открой `/learn`, перейди в «Первый вывод», затем открой «Сигнал» по ссылке `/practice/cs-ex-001`. Выполни `Console.WriteLine("WRONG");` кнопкой «Запустить». Вывод появляется без попытки и XP.
4. Нажми «Проверить». Дождись сохранения первой попытки и перезагрузи страницу. Черновик должен содержать WRONG, сохранённый результат — failed-tests 0/1, XP — 0.
5. Замени WRONG на READY и нажми «Проверить». После сохранения второй попытки перезагрузи страницу. Проверь черновик, passed 1/1 и 10 XP.
6. Повтори Check. Ожидаются три попытки, прежние 10 XP и одно событие `exercise-completed` для `cs-ex-001` в IndexedDB. В Network запросы к API от учебного сценария отсутствуют.
