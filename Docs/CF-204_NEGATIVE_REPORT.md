# CF-204 — Отклонение неверных решений

Проверено: 2026-12-26T18:21:21.976Z. Для каждого задания отправлен C# вариант, печатающий уникальную строку `INTENTIONALLY_WRONG_<ID>`. Ожидаемый вывод задания при этом не менялся; production runner обязан вернуть `failed-tests`.

| ID | Результат | Статус runner | Ожидалось | Неверный вывод |
|---|---|---|---|---|
| cs-ex-001 | REJECTED | failed-tests | `READY\n` | `INTENTIONALLY_WRONG_cs-ex-001\n` |
| cs-ex-002 | REJECTED | failed-tests | `ONLINE\nSYSTEM OK\n` | `INTENTIONALLY_WRONG_cs-ex-002\n` |
| cs-ex-003 | REJECTED | failed-tests | `75\n45\n` | `INTENTIONALLY_WRONG_cs-ex-003\n` |
| cs-ex-004 | REJECTED | failed-tests | `90\n12\n` | `INTENTIONALLY_WRONG_cs-ex-004\n` |
| cs-ex-005 | REJECTED | failed-tests | `A7\n85\nTrue\n` | `INTENTIONALLY_WRONG_cs-ex-005\n` |
| cs-ex-006 | REJECTED | failed-tests | `1.5\nFalse\n` | `INTENTIONALLY_WRONG_cs-ex-006\n` |
| cs-ex-007 | REJECTED | failed-tests | `75\n` | `INTENTIONALLY_WRONG_cs-ex-007\n` |
| cs-ex-008 | REJECTED | failed-tests | `4\n3\n` | `INTENTIONALLY_WRONG_cs-ex-008\n` |
| cs-ex-009 | REJECTED | failed-tests | `True\nFalse\n` | `INTENTIONALLY_WRONG_cs-ex-009\n` |
| cs-ex-010 | REJECTED | failed-tests | `False\nTrue\n` | `INTENTIONALLY_WRONG_cs-ex-010\n` |
| cs-ex-011 | REJECTED | failed-tests | `CLOSED\n` | `INTENTIONALLY_WRONG_cs-ex-011\n` |
| cs-ex-012 | REJECTED | failed-tests | `BOOST\n` | `INTENTIONALLY_WRONG_cs-ex-012\n` |
| cs-ex-013 | REJECTED | failed-tests | `Robot R2: 64% charged\n` | `INTENTIONALLY_WRONG_cs-ex-013\n` |
| cs-ex-014 | REJECTED | failed-tests | `DELTA (5)\n` | `INTENTIONALLY_WRONG_cs-ex-014\n` |
| cs-ex-015 | REJECTED | failed-tests | `5\n4\n3\n2\n1\nLAUNCH\n` | `INTENTIONALLY_WRONG_cs-ex-015\n` |
| cs-ex-016 | REJECTED | failed-tests | `1 OK\n2 OK\n3 CHECK\n4 OK\n5 OK\n6 CHECK\n7 OK\n8 OK\n9 CHECK\n10 OK\n11 OK\n12 CHECK\n` | `INTENTIONALLY_WRONG_cs-ex-016\n` |
| cs-ex-017 | REJECTED | failed-tests | `70\n40\n10\n` | `INTENTIONALLY_WRONG_cs-ex-017\n` |
| cs-ex-018 | REJECTED | failed-tests | `10\n` | `INTENTIONALLY_WRONG_cs-ex-018\n` |
| cs-ex-019 | REJECTED | failed-tests | `145\n4\n` | `INTENTIONALLY_WRONG_cs-ex-019\n` |
| cs-ex-020 | REJECTED | failed-tests | `Day 4: -3\n` | `INTENTIONALLY_WRONG_cs-ex-020\n` |
| cs-ex-021 | REJECTED | failed-tests | `70\n35\n45\n` | `INTENTIONALLY_WRONG_cs-ex-021\n` |
| cs-ex-022 | REJECTED | failed-tests | `90\n100\n0\n` | `INTENTIONALLY_WRONG_cs-ex-022\n` |
| cs-ex-023 | REJECTED | failed-tests | `3\nB2\nC3\nD4\n` | `INTENTIONALLY_WRONG_cs-ex-023\n` |
| cs-ex-024 | REJECTED | failed-tests | `3\n80\n60\n95\n` | `INTENTIONALLY_WRONG_cs-ex-024\n` |
| cs-ex-025 | REJECTED | failed-tests | `35\n0\n` | `INTENTIONALLY_WRONG_cs-ex-025\n` |
| cs-ex-026 | REJECTED | failed-tests | `SOS: 3\n` | `INTENTIONALLY_WRONG_cs-ex-026\n` |
| cs-ex-027 | REJECTED | failed-tests | `A7 has 80\nB2 has 35\n` | `INTENTIONALLY_WRONG_cs-ex-027\n` |
| cs-ex-028 | REJECTED | failed-tests | `20\n0\n` | `INTENTIONALLY_WRONG_cs-ex-028\n` |
| cs-ex-029 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_cs-ex-029\n` |
| cs-ex-030 | REJECTED | failed-tests | `100\n0\n60\n` | `INTENTIONALLY_WRONG_cs-ex-030\n` |
| cs-ex-031 | REJECTED | failed-tests | `A7: 80\n` | `INTENTIONALLY_WRONG_cs-ex-031\n` |
| cs-ex-032 | REJECTED | failed-tests | `A7: 40\nB2: 100\n` | `INTENTIONALLY_WRONG_cs-ex-032\n` |
| cs-ex-033 | REJECTED | failed-tests | `21 C\n45 %\n` | `INTENTIONALLY_WRONG_cs-ex-033\n` |
| cs-ex-034 | REJECTED | failed-tests | `50\n` | `INTENTIONALLY_WRONG_cs-ex-034\n` |
| cs-ex-035 | REJECTED | failed-tests | `Sum: 75\nDamaged: 1\n` | `INTENTIONALLY_WRONG_cs-ex-035\n` |
| cs-ex-036 | REJECTED | failed-tests | `10\nBlock 2 is damaged\n30\n` | `INTENTIONALLY_WRONG_cs-ex-036\n` |
| cs-ex-037 | REJECTED | failed-tests | `60\n80\n95\n` | `INTENTIONALLY_WRONG_cs-ex-037\n` |
| cs-ex-038 | REJECTED | failed-tests | `ANTENNA\nBOLT\nGEAR\n` | `INTENTIONALLY_WRONG_cs-ex-038\n` |
| cs-ex-039 | REJECTED | failed-tests | `True\nFalse\nFalse\n2\n` | `INTENTIONALLY_WRONG_cs-ex-039\n` |
| cs-ex-040 | REJECTED | failed-tests | `True\nFalse\nTrue\nFalse\nEnergy: 10\nBolts: 2\n` | `INTENTIONALLY_WRONG_cs-ex-040\n` |
| cs-ex-041 | REJECTED | failed-tests | `OK\nOK\nNO\nbolt: 3\n` | `INTENTIONALLY_WRONG_cs-ex-041\n` |
| cs-ex-042 | REJECTED | failed-tests | `OK\nBAD AMOUNT\nBAD COMMAND\nBAD AMOUNT\nBAD COMMAND\nOK\nbolt: 3\n` | `INTENTIONALLY_WRONG_cs-ex-042\n` |
| cs-ex-043 | REJECTED | failed-tests | `LOW STOCK\ngear: 4\nwire: 2\n` | `INTENTIONALLY_WRONG_cs-ex-043\n` |
| cs-ex-044 | REJECTED | failed-tests | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` | `INTENTIONALLY_WRONG_cs-ex-044\n` |
| cs-ex-045 | REJECTED | failed-tests | `Настраиваем сигнал Дельты. Частота от 1 до 10.\nПриёмник готов к поиску.\n` | `INTENTIONALLY_WRONG_cs-ex-045\n` |
| int-ex-001 | REJECTED | failed-tests | `4\n100\n` | `INTENTIONALLY_WRONG_int-ex-001\n` |
| int-ex-002 | REJECTED | failed-tests | `30\n45\n` | `INTENTIONALLY_WRONG_int-ex-002\n` |
| int-ex-003 | REJECTED | failed-tests | `20\n` | `INTENTIONALLY_WRONG_int-ex-003\n` |
| int-ex-004 | REJECTED | failed-tests | `5\n` | `INTENTIONALLY_WRONG_int-ex-004\n` |
| int-ex-005 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_int-ex-005\n` |
| int-ex-006 | REJECTED | failed-tests | `True\nFalse\n` | `INTENTIONALLY_WRONG_int-ex-006\n` |
| int-ex-007 | REJECTED | failed-tests | `15\n` | `INTENTIONALLY_WRONG_int-ex-007\n` |
| int-ex-008 | REJECTED | failed-tests | `42\n` | `INTENTIONALLY_WRONG_int-ex-008\n` |
| int-ex-009 | REJECTED | failed-tests | `30\n40\n` | `INTENTIONALLY_WRONG_int-ex-009\n` |
| int-ex-010 | REJECTED | failed-tests | `100\n75\n` | `INTENTIONALLY_WRONG_int-ex-010\n` |

Итог: **55/55** неверных вариантов отклонено.

Повторить: `npm run content:verify-wasm`.