# CF-204 — Отклонение неверных решений

Проверено: 2026-12-21T14:45:28.922Z. Для каждого задания отправлен C# вариант, печатающий уникальную строку `INTENTIONALLY_WRONG_<ID>`. Ожидаемый вывод задания при этом не менялся; production runner обязан вернуть `failed-tests`.

| ID | Результат | Статус runner | Ожидалось | Неверный вывод |
|---|---|---|---|---|
| cs-ex-001 | REJECTED | failed-tests | `READY\n` | `INTENTIONALLY_WRONG_cs-ex-001\n` |
| cs-ex-002 | REJECTED | failed-tests | `ONLINE\nSYSTEM OK\n` | `INTENTIONALLY_WRONG_cs-ex-002\n` |
| cs-ex-003 | REJECTED | failed-tests | `75\n` | `INTENTIONALLY_WRONG_cs-ex-003\n` |
| cs-ex-004 | REJECTED | failed-tests | `35\n` | `INTENTIONALLY_WRONG_cs-ex-004\n` |
| cs-ex-005 | REJECTED | failed-tests | `A7\n80\nTrue\n` | `INTENTIONALLY_WRONG_cs-ex-005\n` |
| cs-ex-006 | REJECTED | failed-tests | `2.5\n` | `INTENTIONALLY_WRONG_cs-ex-006\n` |
| cs-ex-007 | REJECTED | failed-tests | `65\n` | `INTENTIONALLY_WRONG_cs-ex-007\n` |
| cs-ex-008 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_cs-ex-008\n` |
| cs-ex-009 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_cs-ex-009\n` |
| cs-ex-010 | REJECTED | failed-tests | `False\n` | `INTENTIONALLY_WRONG_cs-ex-010\n` |
| cs-ex-011 | REJECTED | failed-tests | `OPEN\nCLOSED\n` | `INTENTIONALLY_WRONG_cs-ex-011\n` |
| cs-ex-012 | REJECTED | failed-tests | `ECO\nNORMAL\n` | `INTENTIONALLY_WRONG_cs-ex-012\n` |
| cs-ex-013 | REJECTED | failed-tests | `Robot: R2\n` | `INTENTIONALLY_WRONG_cs-ex-013\n` |
| cs-ex-014 | REJECTED | failed-tests | `Route Delta: 5\nBackup signal length: 0\n` | `INTENTIONALLY_WRONG_cs-ex-014\n` |
| cs-ex-015 | REJECTED | failed-tests | `1\n2\n3\n4\n` | `INTENTIONALLY_WRONG_cs-ex-015\n` |
| cs-ex-016 | REJECTED | failed-tests | `15\n1\n` | `INTENTIONALLY_WRONG_cs-ex-016\n` |
| cs-ex-017 | REJECTED | failed-tests | `3\n2\n1\n` | `INTENTIONALLY_WRONG_cs-ex-017\n` |
| cs-ex-018 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_cs-ex-018\n` |
| cs-ex-019 | REJECTED | failed-tests | `15\n0\n` | `INTENTIONALLY_WRONG_cs-ex-019\n` |
| cs-ex-020 | REJECTED | failed-tests | `-2\n-4\n` | `INTENTIONALLY_WRONG_cs-ex-020\n` |
| cs-ex-021 | REJECTED | failed-tests | `42\n0\n7\n` | `INTENTIONALLY_WRONG_cs-ex-021\n` |
| cs-ex-022 | REJECTED | failed-tests | `0\n0\n40\n100\n100\n` | `INTENTIONALLY_WRONG_cs-ex-022\n` |
| cs-ex-023 | REJECTED | failed-tests | `2\nBolt\nGear\n` | `INTENTIONALLY_WRONG_cs-ex-023\n` |
| cs-ex-024 | REJECTED | failed-tests | `2\n4\n7\n0\n` | `INTENTIONALLY_WRONG_cs-ex-024\n` |
| cs-ex-025 | REJECTED | failed-tests | `4\n0\n` | `INTENTIONALLY_WRONG_cs-ex-025\n` |
| cs-ex-026 | REJECTED | failed-tests | `2\n1\n0\n` | `INTENTIONALLY_WRONG_cs-ex-026\n` |
| cs-ex-027 | REJECTED | failed-tests | `30\n` | `INTENTIONALLY_WRONG_cs-ex-027\n` |
| cs-ex-028 | REJECTED | failed-tests | `10\n20\n` | `INTENTIONALLY_WRONG_cs-ex-028\n` |
| cs-ex-029 | REJECTED | failed-tests | `25\n` | `INTENTIONALLY_WRONG_cs-ex-029\n` |
| cs-ex-030 | REJECTED | failed-tests | `0\n100\n` | `INTENTIONALLY_WRONG_cs-ex-030\n` |
| cs-ex-031 | REJECTED | failed-tests | `60\n` | `INTENTIONALLY_WRONG_cs-ex-031\n` |
| cs-ex-032 | REJECTED | failed-tests | `100\n` | `INTENTIONALLY_WRONG_cs-ex-032\n` |
| cs-ex-033 | REJECTED | failed-tests | `12\n` | `INTENTIONALLY_WRONG_cs-ex-033\n` |
| cs-ex-034 | REJECTED | failed-tests | `3\n8\n` | `INTENTIONALLY_WRONG_cs-ex-034\n` |
| cs-ex-035 | REJECTED | failed-tests | `42\nINVALID\nINVALID\n` | `INTENTIONALLY_WRONG_cs-ex-035\n` |
| cs-ex-036 | REJECTED | failed-tests | `INVALID\n` | `INTENTIONALLY_WRONG_cs-ex-036\n` |
| cs-ex-037 | REJECTED | failed-tests | `3\n5\n` | `INTENTIONALLY_WRONG_cs-ex-037\n` |
| cs-ex-038 | REJECTED | failed-tests | `M1\nM2\n` | `INTENTIONALLY_WRONG_cs-ex-038\n` |
| cs-ex-039 | REJECTED | failed-tests | `5\n5\n5\n8\n` | `INTENTIONALLY_WRONG_cs-ex-039\n` |
| cs-ex-040 | REJECTED | failed-tests | `Energy: 75\n` | `INTENTIONALLY_WRONG_cs-ex-040\n` |

Итог: **40/40** неверных вариантов отклонено.

Повторить: `npm run content:verify-wasm`.