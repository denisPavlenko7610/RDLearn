# CF-204 — Отклонение неверных решений

Проверено: 2026-12-28T14:07:45.861Z. Для каждого задания отправлен C# вариант, печатающий уникальную строку `INTENTIONALLY_WRONG_<ID>`. Ожидаемый вывод задания при этом не менялся; production runner обязан вернуть `failed-tests`.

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
| cs-ex-046 | REJECTED | failed-tests | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` | `INTENTIONALLY_WRONG_cs-ex-046\n` |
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
| jun-ex-001 | REJECTED | failed-tests | `north     12.5\neast       7.3\n` | `INTENTIONALLY_WRONG_jun-ex-001\n` |
| jun-ex-002 | REJECTED | failed-tests | `02:05\n` | `INTENTIONALLY_WRONG_jun-ex-002\n` |
| jun-ex-003 | REJECTED | failed-tests | `18\n` | `INTENTIONALLY_WRONG_jun-ex-003\n` |
| jun-ex-004 | REJECTED | failed-tests | `15\n8\nLow: 2\n` | `INTENTIONALLY_WRONG_jun-ex-004\n` |
| jun-ex-005 | REJECTED | failed-tests | `3.5\n` | `INTENTIONALLY_WRONG_jun-ex-005\n` |
| jun-ex-006 | REJECTED | failed-tests | `Sum: 19\nSkipped: 1\n` | `INTENTIONALLY_WRONG_jun-ex-006\n` |
| jun-ex-007 | REJECTED | failed-tests | `3000000000\n` | `INTENTIONALLY_WRONG_jun-ex-007\n` |
| jun-ex-008 | REJECTED | failed-tests | `0.3\n` | `INTENTIONALLY_WRONG_jun-ex-008\n` |
| jun-ex-009 | REJECTED | failed-tests | `21\nno data\n0\n` | `INTENTIONALLY_WRONG_jun-ex-009\n` |
| jun-ex-010 | REJECTED | failed-tests | `15\n` | `INTENTIONALLY_WRONG_jun-ex-010\n` |
| jun-ex-011 | REJECTED | failed-tests | `FULL\nNORMAL\nECO\nOFF\n` | `INTENTIONALLY_WRONG_jun-ex-011\n` |
| jun-ex-012 | REJECTED | failed-tests | `? jump\n1\n` | `INTENTIONALLY_WRONG_jun-ex-012\n` |
| jun-ex-013 | REJECTED | failed-tests | `bolt, nut, wire\n` | `INTENTIONALLY_WRONG_jun-ex-013\n` |
| jun-ex-014 | REJECTED | failed-tests | `no power\ndoor: stuck\nErrors: 2\n` | `INTENTIONALLY_WRONG_jun-ex-014\n` |
| jun-ex-015 | REJECTED | failed-tests | `####\n####\n` | `INTENTIONALLY_WRONG_jun-ex-015\n` |
| jun-ex-016 | REJECTED | failed-tests | `7: 0 and 2\n` | `INTENTIONALLY_WRONG_jun-ex-016\n` |
| jun-ex-017 | REJECTED | failed-tests | `1\n` | `INTENTIONALLY_WRONG_jun-ex-017\n` |
| jun-ex-018 | REJECTED | failed-tests | `12\n` | `INTENTIONALLY_WRONG_jun-ex-018\n` |
| jun-ex-019 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_jun-ex-019\n` |
| jun-ex-020 | REJECTED | failed-tests | `0: 9\n1: 13\n2: 3\nMax: 1\n` | `INTENTIONALLY_WRONG_jun-ex-020\n` |
| jun-ex-021 | REJECTED | failed-tests | `2..9\n` | `INTENTIONALLY_WRONG_jun-ex-021\n` |
| jun-ex-022 | REJECTED | failed-tests | `True\nFalse\nTrue\n0\n` | `INTENTIONALLY_WRONG_jun-ex-022\n` |
| jun-ex-023 | REJECTED | failed-tests | `2\n15 5\n` | `INTENTIONALLY_WRONG_jun-ex-023\n` |
| jun-ex-024 | REJECTED | failed-tests | `B2 C3 A7\n` | `INTENTIONALLY_WRONG_jun-ex-024\n` |
| jun-ex-025 | REJECTED | failed-tests | `7\n4\nUnique: 3\n` | `INTENTIONALLY_WRONG_jun-ex-025\n` |
| jun-ex-026 | REJECTED | failed-tests | `OK\nBROKEN\nBROKEN\n` | `INTENTIONALLY_WRONG_jun-ex-026\n` |
| jun-ex-027 | REJECTED | failed-tests | `1. gate\n2. lamp\n3. door\n` | `INTENTIONALLY_WRONG_jun-ex-027\n` |
| jun-ex-028 | REJECTED | failed-tests | `15\n100\n0\n` | `INTENTIONALLY_WRONG_jun-ex-028\n` |
| jun-ex-029 | REJECTED | failed-tests | `deliver\nrepair\nwait\n` | `INTENTIONALLY_WRONG_jun-ex-029\n` |
| jun-ex-030 | REJECTED | failed-tests | `A7: 20\nT1: 35\n` | `INTENTIONALLY_WRONG_jun-ex-030\n` |
| jun-ex-031 | REJECTED | failed-tests | `ALARM 75\nOK 2\n` | `INTENTIONALLY_WRONG_jun-ex-031\n` |
| jun-ex-032 | REJECTED | failed-tests | `--- report ---\nBolts: 40\nSigned: Kai\n--- report ---\nGates closed\nSigned: Kai\n` | `INTENTIONALLY_WRONG_jun-ex-032\n` |
| jun-ex-033 | REJECTED | failed-tests | `Closed: 2\n` | `INTENTIONALLY_WRONG_jun-ex-033\n` |
| jun-ex-034 | REJECTED | failed-tests | `Opening\nOpen\nClosed\nOpening\n` | `INTENTIONALLY_WRONG_jun-ex-034\n` |
| jun-ex-035 | REJECTED | failed-tests | `Loaded 20\nRejected 0\nRejected 51\n` | `INTENTIONALLY_WRONG_jun-ex-035\n` |
| jun-ex-036 | REJECTED | failed-tests | `Left 6\nChecked\nMissing 3\nChecked\n` | `INTENTIONALLY_WRONG_jun-ex-036\n` |
| jun-ex-037 | REJECTED | failed-tests | `5\n15\n40\n` | `INTENTIONALLY_WRONG_jun-ex-037\n` |
| jun-ex-038 | REJECTED | failed-tests | `north: 12\nwest: 6\neast: 4\n` | `INTENTIONALLY_WRONG_jun-ex-038\n` |
| jun-ex-039 | REJECTED | failed-tests | `1 gate Done\n2: Wrong order\n` | `INTENTIONALLY_WRONG_jun-ex-039\n` |
| jun-ex-040 | REJECTED | failed-tests | `Added 1\nInWork\nNot found\nWrong order\nDone\nUnknown command\n` | `INTENTIONALLY_WRONG_jun-ex-040\n` |
| jun-ex-041 | REJECTED | failed-tests | `New: 2\nInWork: 1\nDone: 1\nReady: 25%\n` | `INTENTIONALLY_WRONG_jun-ex-041\n` |

Итог: **97/97** неверных вариантов отклонено.

Повторить: `npm run content:verify-wasm`.