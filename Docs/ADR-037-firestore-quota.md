# ADR-037: остаток бесплатного лимита Firestore

- Статус: принят, 2026-12-30.
- Дополняет [ADR-010](ADR-010-cloud-progress.md) и [ADR-019](ADR-019-visit-counter.md).

## Контекст

Прогресс и настройки учеников лежат в Firestore на бесплатном плане: 50 000 чтений, 20 000 записей и 20 000 удалений в
день, 1 ГиБ хранения. Владелец хочет видеть остаток на сайте, рядом с числом посетителей.

## Решение

Функция Pages `/api/v1/cloud-usage` (`tools/deployment/pages/site-worker.js`) берёт числа из Cloud Monitoring:
`document/read_count`, `write_count`, `delete_count` с полуночи по Калифорнии и `storage/data_and_index_storage_bytes`.
Ответ хранится 15 минут и один на всех. Браузер получает только четыре числа.

Доступ даёт секрет `FIREBASE_USAGE_KEY`: JSON-ключ сервисного аккаунта с одной ролью **Monitoring Viewer**
(`roles/monitoring.viewer`). Такой аккаунт видит статистику, но не данные учеников. Для уборки старых копий ключ другой:
этот к документам не подходит. Без секрета функция отвечает `503`. Если статистика или замер недоступны,
страница показывает общий лимит и сообщает, что остаток неизвестен.
При отказе она отвечает `502` и коротко называет причину: `key is not JSON`, `key of another project`,
`token 400 …`, `monitoring 403 SERVICE_DISABLED`
(не включён Cloud Monitoring API) или `monitoring 403 IAM_PERMISSION_DENIED` (нет роли Monitoring Viewer).

## Ограничения

- Google показывает числа с опозданием на минуты, размер хранения измеряет реже.
- Исходящий трафик (10 ГиБ в месяц) не показан.
- Лимиты записаны в `apps/web/src/infrastructure/hosting/cloud-usage.ts`: Google не отдаёт их через этот API.
