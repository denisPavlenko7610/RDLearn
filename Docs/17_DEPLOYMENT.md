# Размещение RDLearn

## Локальная проверка production

После `npm ci` установи адреса для пары preview и собери оба приложения.

```powershell
$env:VITE_RUNNER_ORIGIN = 'http://localhost:4174'
$env:VITE_APP_ORIGIN = 'http://127.0.0.1:4173'
npm run build
npm run preview:web
```

Во втором терминале выполни `npm --workspace apps/runner run preview -- --host localhost`.

Для CF-207 открой web в чистом браузерном профиле без запущенного API. Дождись готовности runner. В текущей лаборатории Check на эталоне даёт 6/6, Run выводит Hello World и 42. Ошибка неизвестной переменной даёт CS0103, повторный запуск после сброса проходит. Проверь отсутствие запросов к API. Для продуктового сценария используй критерии CF-2211.

## Публичное размещение

Основной профиль — ASP.NET Core и React с одного адреса, runner на отдельном HTTPS-origin. Кандидаты первого бесплатного релиза — Render для ASP.NET Core и Cloudflare Pages для runner. Перед выбором проверь лимиты, квоты, холодный старт и стоимость. [Render](https://render.com/docs/free) · [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/)

- Явно задай `VITE_APP_ORIGIN` и `VITE_RUNNER_ORIGIN` при сборке. `VITE_SITE_URL` задаёт канонический HTTPS-origin для sitemap; если переменная не задана, используется `https://rdlearn.onrender.com`. Сборка также генерирует `robots.txt` с адресом sitemap. Конфигурация Vite генерирует `dist/_headers` для Pages. Для другого статического хоста настрой эквивалентные заголовки. [Правила Pages](https://developers.cloudflare.com/pages/configuration/headers/)
- `npm run publish:api` собирает оба приложения и включает web-артефакты в ASP.NET-публикацию. Dockerfile содержит сборку основного хоста. Runner выкладывается отдельно из того же коммита. Для CSP основного хоста задай `VITE_RUNNER_ORIGIN` и при запуске ASP.NET.
- Автономный профиль публикует `apps/web/dist` и `apps/runner/dist` на разных origin. При смене origin сайта перенос IndexedDB возможен через экспорт и импорт.
- В публичном smoke проверь прямые ссылки, `/api/v1/health`, 404 API и assets, CSP обоих origin, MIME `application/wasm`, кэширование, Run/Check/Stop, черновики и прогресс. Запиши версии обоих артефактов, размер и холодный старт. При сбое верни совместимую пару сборок. Храни секреты в настройках CI вне переменных `VITE_*`.

Критерии выпуска — [этап C](../Tasks/ROADMAP.md). Фактическое состояние — [STATUS](STATUS.md).
