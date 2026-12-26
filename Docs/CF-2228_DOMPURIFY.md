# CF-2228: DOMPurify в Monaco

Оценка от 2026-12-23: уязвимости из `npm audit` к RDLearn **не применимы**. Зависимости не менялись.

## Что сообщает audit

`monaco-editor 0.58.0` (последняя стабильная) тянет `dompurify 3.4.17`:

- [GHSA-qm7q-q8h9-jg8q](https://github.com/advisories/GHSA-qm7q-q8h9-jg8q), medium, исправлено в 3.4.18;
- [GHSA-hrxw-jjj6-2g2j](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j), high, исправлено в 3.5.0.

Обе требуют `SAFE_FOR_TEMPLATES: true` и повторной компиляции очищенной разметки шаблонизатором (Vue, AngularJS).

## Почему не применимо

- Опция по умолчанию выключена, и ни Monaco, ни приложение её не включают.
- Шаблонизатора, который компилирует DOM, в приложении нет.

## Почему не override и не `audit fix --force`

- Monaco использует копию DOMPurify внутри своего пакета (`esm/vs/base/browser/dompurify/dompurify.js`). npm `overrides` заменил бы только
  неиспользуемый пакет в `node_modules`: audit замолчал бы, а код в сборке остался прежним.
- `audit fix --force` понижает Monaco до 0.53.0.

## Когда пересмотреть

Тест `apps/web/test/practice/monaco-dompurify.test.mjs` падает, если Monaco или приложение начинают использовать `SAFE_FOR_TEMPLATES`. Пересмотреть также при
обновлении Monaco с DOMPurify не ниже 3.5.0 (тогда документ и тест удалить) и при новом предупреждении audit: эта оценка покрывает только два
перечисленных.
