# CF-203 — C# эталоны в браузерном WASM runner

Проверено: 2026-12-28T14:07:45.861Z. Microsoft Edge headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 10); нормализованы только CRLF/LF.

| ID | Результат | Статус runner | Ожидалось | Получено |
|---|---|---|---|---|
| cs-ex-001 | PASS | passed | `READY\n` | `READY\n` |
| cs-ex-002 | PASS | passed | `ONLINE\nSYSTEM OK\n` | `ONLINE\nSYSTEM OK\n` |
| cs-ex-003 | PASS | passed | `75\n45\n` | `75\n45\n` |
| cs-ex-004 | PASS | passed | `90\n12\n` | `90\n12\n` |
| cs-ex-005 | PASS | passed | `A7\n85\nTrue\n` | `A7\n85\nTrue\n` |
| cs-ex-006 | PASS | passed | `1.5\nFalse\n` | `1.5\nFalse\n` |
| cs-ex-007 | PASS | passed | `75\n` | `75\n` |
| cs-ex-008 | PASS | passed | `4\n3\n` | `4\n3\n` |
| cs-ex-009 | PASS | passed | `True\nFalse\n` | `True\nFalse\n` |
| cs-ex-010 | PASS | passed | `False\nTrue\n` | `False\nTrue\n` |
| cs-ex-011 | PASS | passed | `CLOSED\n` | `CLOSED\n` |
| cs-ex-012 | PASS | passed | `BOOST\n` | `BOOST\n` |
| cs-ex-013 | PASS | passed | `Robot R2: 64% charged\n` | `Robot R2: 64% charged\n` |
| cs-ex-014 | PASS | passed | `DELTA (5)\n` | `DELTA (5)\n` |
| cs-ex-015 | PASS | passed | `5\n4\n3\n2\n1\nLAUNCH\n` | `5\n4\n3\n2\n1\nLAUNCH\n` |
| cs-ex-016 | PASS | passed | `1 OK\n2 OK\n3 CHECK\n4 OK\n5 OK\n6 CHECK\n7 OK\n8 OK\n9 CHECK\n10 OK\n11 OK\n12 CHECK\n` | `1 OK\n2 OK\n3 CHECK\n4 OK\n5 OK\n6 CHECK\n7 OK\n8 OK\n9 CHECK\n10 OK\n11 OK\n12 CHECK\n` |
| cs-ex-017 | PASS | passed | `70\n40\n10\n` | `70\n40\n10\n` |
| cs-ex-018 | PASS | passed | `10\n` | `10\n` |
| cs-ex-019 | PASS | passed | `145\n4\n` | `145\n4\n` |
| cs-ex-020 | PASS | passed | `Day 4: -3\n` | `Day 4: -3\n` |
| cs-ex-021 | PASS | passed | `70\n35\n45\n` | `70\n35\n45\n` |
| cs-ex-022 | PASS | passed | `90\n100\n0\n` | `90\n100\n0\n` |
| cs-ex-023 | PASS | passed | `3\nB2\nC3\nD4\n` | `3\nB2\nC3\nD4\n` |
| cs-ex-024 | PASS | passed | `3\n80\n60\n95\n` | `3\n80\n60\n95\n` |
| cs-ex-025 | PASS | passed | `35\n0\n` | `35\n0\n` |
| cs-ex-026 | PASS | passed | `SOS: 3\n` | `SOS: 3\n` |
| cs-ex-027 | PASS | passed | `A7 has 80\nB2 has 35\n` | `A7 has 80\nB2 has 35\n` |
| cs-ex-028 | PASS | passed | `20\n0\n` | `20\n0\n` |
| cs-ex-029 | PASS | passed | `3\n` | `3\n` |
| cs-ex-030 | PASS | passed | `100\n0\n60\n` | `100\n0\n60\n` |
| cs-ex-031 | PASS | passed | `A7: 80\n` | `A7: 80\n` |
| cs-ex-032 | PASS | passed | `A7: 40\nB2: 100\n` | `A7: 40\nB2: 100\n` |
| cs-ex-033 | PASS | passed | `21 C\n45 %\n` | `21 C\n45 %\n` |
| cs-ex-034 | PASS | passed | `50\n` | `50\n` |
| cs-ex-035 | PASS | passed | `Sum: 75\nDamaged: 1\n` | `Sum: 75\nDamaged: 1\n` |
| cs-ex-036 | PASS | passed | `10\nBlock 2 is damaged\n30\n` | `10\nBlock 2 is damaged\n30\n` |
| cs-ex-037 | PASS | passed | `60\n80\n95\n` | `60\n80\n95\n` |
| cs-ex-038 | PASS | passed | `ANTENNA\nBOLT\nGEAR\n` | `ANTENNA\nBOLT\nGEAR\n` |
| cs-ex-039 | PASS | passed | `True\nFalse\nFalse\n2\n` | `True\nFalse\nFalse\n2\n` |
| cs-ex-040 | PASS | passed | `True\nFalse\nTrue\nFalse\nEnergy: 10\nBolts: 2\n` | `True\nFalse\nTrue\nFalse\nEnergy: 10\nBolts: 2\n` |
| cs-ex-041 | PASS | passed | `OK\nOK\nNO\nbolt: 3\n` | `OK\nOK\nNO\nbolt: 3\n` |
| cs-ex-042 | PASS | passed | `OK\nBAD AMOUNT\nBAD COMMAND\nBAD AMOUNT\nBAD COMMAND\nOK\nbolt: 3\n` | `OK\nBAD AMOUNT\nBAD COMMAND\nBAD AMOUNT\nBAD COMMAND\nOK\nbolt: 3\n` |
| cs-ex-043 | PASS | passed | `LOW STOCK\ngear: 4\nwire: 2\n` | `LOW STOCK\ngear: 4\nwire: 2\n` |
| cs-ex-044 | PASS | passed | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` |
| cs-ex-045 | PASS | passed | `Настраиваем сигнал Дельты. Частота от 1 до 10.\nПриёмник готов к поиску.\n` | `Настраиваем сигнал Дельты. Частота от 1 до 10.\nПриёмник готов к поиску.\n` |
| cs-ex-046 | PASS | passed | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` |
| int-ex-001 | PASS | passed | `4\n100\n` | `4\n100\n` |
| int-ex-002 | PASS | passed | `30\n45\n` | `30\n45\n` |
| int-ex-003 | PASS | passed | `20\n` | `20\n` |
| int-ex-004 | PASS | passed | `5\n` | `5\n` |
| int-ex-005 | PASS | passed | `True\n` | `True\n` |
| int-ex-006 | PASS | passed | `True\nFalse\n` | `True\nFalse\n` |
| int-ex-007 | PASS | passed | `15\n` | `15\n` |
| int-ex-008 | PASS | passed | `42\n` | `42\n` |
| int-ex-009 | PASS | passed | `30\n40\n` | `30\n40\n` |
| int-ex-010 | PASS | passed | `100\n75\n` | `100\n75\n` |
| jun-ex-001 | PASS | passed | `north     12.5\neast       7.3\n` | `north     12.5\neast       7.3\n` |
| jun-ex-002 | PASS | passed | `02:05\n` | `02:05\n` |
| jun-ex-003 | PASS | passed | `18\n` | `18\n` |
| jun-ex-004 | PASS | passed | `15\n8\nLow: 2\n` | `15\n8\nLow: 2\n` |
| jun-ex-005 | PASS | passed | `3.5\n` | `3.5\n` |
| jun-ex-006 | PASS | passed | `Sum: 19\nSkipped: 1\n` | `Sum: 19\nSkipped: 1\n` |
| jun-ex-007 | PASS | passed | `3000000000\n` | `3000000000\n` |
| jun-ex-008 | PASS | passed | `0.3\n` | `0.3\n` |
| jun-ex-009 | PASS | passed | `21\nno data\n0\n` | `21\nno data\n0\n` |
| jun-ex-010 | PASS | passed | `15\n` | `15\n` |
| jun-ex-011 | PASS | passed | `FULL\nNORMAL\nECO\nOFF\n` | `FULL\nNORMAL\nECO\nOFF\n` |
| jun-ex-012 | PASS | passed | `? jump\n1\n` | `? jump\n1\n` |
| jun-ex-013 | PASS | passed | `bolt, nut, wire\n` | `bolt, nut, wire\n` |
| jun-ex-014 | PASS | passed | `no power\ndoor: stuck\nErrors: 2\n` | `no power\ndoor: stuck\nErrors: 2\n` |
| jun-ex-015 | PASS | passed | `####\n####\n` | `####\n####\n` |
| jun-ex-016 | PASS | passed | `7: 0 and 2\n` | `7: 0 and 2\n` |
| jun-ex-017 | PASS | passed | `1\n` | `1\n` |
| jun-ex-018 | PASS | passed | `12\n` | `12\n` |
| jun-ex-019 | PASS | passed | `3\n` | `3\n` |
| jun-ex-020 | PASS | passed | `0: 9\n1: 13\n2: 3\nMax: 1\n` | `0: 9\n1: 13\n2: 3\nMax: 1\n` |
| jun-ex-021 | PASS | passed | `2..9\n` | `2..9\n` |
| jun-ex-022 | PASS | passed | `True\nFalse\nTrue\n0\n` | `True\nFalse\nTrue\n0\n` |
| jun-ex-023 | PASS | passed | `2\n15 5\n` | `2\n15 5\n` |
| jun-ex-024 | PASS | passed | `B2 C3 A7\n` | `B2 C3 A7\n` |
| jun-ex-025 | PASS | passed | `7\n4\nUnique: 3\n` | `7\n4\nUnique: 3\n` |
| jun-ex-026 | PASS | passed | `OK\nBROKEN\nBROKEN\n` | `OK\nBROKEN\nBROKEN\n` |
| jun-ex-027 | PASS | passed | `1. gate\n2. lamp\n3. door\n` | `1. gate\n2. lamp\n3. door\n` |
| jun-ex-028 | PASS | passed | `15\n100\n0\n` | `15\n100\n0\n` |
| jun-ex-029 | PASS | passed | `deliver\nrepair\nwait\n` | `deliver\nrepair\nwait\n` |
| jun-ex-030 | PASS | passed | `A7: 20\nT1: 35\n` | `A7: 20\nT1: 35\n` |
| jun-ex-031 | PASS | passed | `ALARM 75\nOK 2\n` | `ALARM 75\nOK 2\n` |
| jun-ex-032 | PASS | passed | `--- report ---\nBolts: 40\nSigned: Kai\n--- report ---\nGates closed\nSigned: Kai\n` | `--- report ---\nBolts: 40\nSigned: Kai\n--- report ---\nGates closed\nSigned: Kai\n` |
| jun-ex-033 | PASS | passed | `Closed: 2\n` | `Closed: 2\n` |
| jun-ex-034 | PASS | passed | `Opening\nOpen\nClosed\nOpening\n` | `Opening\nOpen\nClosed\nOpening\n` |
| jun-ex-035 | PASS | passed | `Loaded 20\nRejected 0\nRejected 51\n` | `Loaded 20\nRejected 0\nRejected 51\n` |
| jun-ex-036 | PASS | passed | `Left 6\nChecked\nMissing 3\nChecked\n` | `Left 6\nChecked\nMissing 3\nChecked\n` |
| jun-ex-037 | PASS | passed | `5\n15\n40\n` | `5\n15\n40\n` |
| jun-ex-038 | PASS | passed | `north: 12\nwest: 6\neast: 4\n` | `north: 12\nwest: 6\neast: 4\n` |
| jun-ex-039 | PASS | passed | `1 gate Done\n2: Wrong order\n` | `1 gate Done\n2: Wrong order\n` |
| jun-ex-040 | PASS | passed | `Added 1\nInWork\nNot found\nWrong order\nDone\nUnknown command\n` | `Added 1\nInWork\nNot found\nWrong order\nDone\nUnknown command\n` |
| jun-ex-041 | PASS | passed | `New: 2\nInWork: 1\nDone: 1\nReady: 25%\n` | `New: 2\nInWork: 1\nDone: 1\nReady: 25%\n` |

Итог: **97/97**.

Повторить: `npm run content:verify-wasm` (нужны отчёт CF-202 и браузер: Microsoft Edge на Windows, Chromium из Playwright на других системах).