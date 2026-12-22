# ASP.NET Core и публикация

[Реестр](README.md) · [Порядок работ](ROADMAP.md)

## ASP.NET Core

- CF-140 **done** · [P0] Проверить границы ASP.NET Core на функциональном каталоге — HTTP-обработчик вызывает прикладную логику, источник контента подменяется в интеграционном тесте. Прогресс и runner используют свои клиентские границы. [Результат](../Docs/STATUS.md#cf-140--граница-каталога-api)
- CF-141 **done** · [P0] Создать composition root — DI регистрируется в API. [Результат](../Docs/STATUS.md#cf-141--composition-root-api)
- CF-142 **done** · [P0] Добавить health endpoint — возвращает статус. [Доказательство](../Docs/STATUS.md#cf-200--аудит-реализации-cf-001199)
- CF-143 **done** · [P0] Добавить GET courses — данные из общего manifest. [Результат](../Docs/STATUS.md#cf-143--каталог-курсов-api)
- CF-144 **done** · [P0] Добавить GET course by ID — корректный 404. [Результат](../Docs/STATUS.md#cf-144--курс-по-id-api)
- CF-145 **done** · [P0] Добавить ProblemDetails — ошибки структурированы. [Результат](../Docs/STATUS.md#cf-145--структурированные-ошибки-api)
- CF-146 **done** · [P0] Добавить OpenAPI — контракт генерируется. [Результат](../Docs/STATUS.md#cf-146--генерация-openapi)
- CF-147 **done** · [P0] Добавить integration tests — успешные и ошибочные запросы проверены. [Результат](../Docs/STATUS.md#cf-147--integration-tests-api)
- CF-148 **done** · [P0] Документировать локальный API — frontend работает и без него. [Результат](../Docs/STATUS.md#cf-148--локальный-api)

## QA и публикация

- CF-149 **done** · [P0] Добавить xUnit — Release-тесты API выполняются. [Результат](../Docs/STATUS.md#cf-149--xunit)
- CF-150 **done** · [P0] Включить frontend unit tests в обязательную проверку — `npm run test:web` выполняет web-тесты и запускается в CI на push и pull request. [Результат](../Docs/STATUS.md#cf-150--frontend-unit-tests-в-ci)
- CF-151 **done** · [P0] Добавить Playwright — `npm run test:e2e` проходит путь от каталога до успешной проверки задания в browser WASM runner. [Результат](../Docs/STATUS.md#cf-151--playwright-e2e)
- CF-152 **done** · [P0] Проверить reload и deep links — прямой вход и перезагрузка каталога, курса, урока и упражнения проверены в Playwright. [Результат](../Docs/STATUS.md#cf-152--прямые-ссылки-и-перезагрузка)
- CF-153 **done** · [P0] Проверить Firefox и WebKit — запуск задания и deep links с reload прошли в обоих движках. [Результат](../Docs/STATUS.md#cf-153--firefox-и-webkit)
- CF-154 **done** · [P0] Проверить клавиатурную навигацию — видимый focus сохраняется при переходах по ссылкам и переключении панелей. [Результат](../Docs/STATUS.md#cf-154--клавиатурная-навигация)
- CF-155 **done** · [P0] Проверить контраст и reduced motion — основные пары текст/поверхность обеих тем соответствуют WCAG AA, системное уменьшение движения сокращает анимации и переходы. [Результат](../Docs/STATUS.md#cf-155--контраст-и-reduced-motion)
- CF-156 **done** · [P0] Проверить потерю сети — ошибка загрузки WASM runtime отображается, повтор после восстановления сети запускает среду. [Результат](../Docs/STATUS.md#cf-156--потеря-сети-runner)
- CF-157 **done** · [P0] Проверить экспорт и восстановление — E2E подтвердил точное совпадение записей восьми таблиц после экспорта и подтверждённого восстановления. [Результат](../Docs/STATUS.md#cf-157--экспорт-и-восстановление)
- CF-158 **done** · [P0] Проверить размер initial bundle — production entry измерен отдельно от ленивого редактора и runner. [Результат](../Docs/STATUS.md#cf-158--размер-initial-bundle)
- CF-159 **done** · [P0] Проверить количество и размер файлов — оба статических сайта укладываются в лимиты Cloudflare Pages Free. [Результат](../Docs/STATUS.md#cf-159--размер-статических-артефактов)
- CF-160 **done** · [P0] Создать GitHub Actions CI — web/content, .NET и cross-browser E2E jobs запускаются для push и pull request, production artifacts проверяются по лимитам. [Результат](../Docs/STATUS.md#cf-160--github-actions-ci)
- CF-161 **blocked** · [P0] Создать deploy workflow — нужны подтверждённые production targets, origin-ы и настроенные GitHub deploy credentials; доступ к настройкам отсутствует. [Блокер](../Docs/STATUS.md#cf-161--deploy-workflow)
- CF-162 **done** · [P0] Добавить headers и CSP — заголовки API и политики обоих статических origin-ов покрыты тестами и production build. [Результат](../Docs/STATUS.md#cf-162--security-headers-и-csp)
- CF-163 **done** · [P0] Создать NOTICE — production npm dependencies, NuGet packages и bundled .NET/Roslyn components перечислены с лицензиями и upstream notice sources. [Результат](../Docs/STATUS.md#cf-163--notice-и-сторонние-лицензии)
- CF-164 **done** · [P0] Добавить README — локальный запуск и добавление C#-урока, манифестов и проверок описаны. [Результат](../Docs/STATUS.md#cf-164--readme-запуск-и-добавление-урока)
- CF-165 **done** · [P0] Создать release checklist — подготовка кандидата, публичный smoke по профилям, rollback совместимой пары и отчёт описаны. [Результат](../Docs/STATUS.md#cf-165--release-checklist)
- CF-166 [P0] Выпустить MVP — публичный URL проверен или blocker задокументирован
