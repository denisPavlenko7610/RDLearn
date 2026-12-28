# CF-202 — .NET эталонные решения

Проверено: 2026-12-28T13:47:17.331Z. Цель: .NET 10, отдельный временный console-проект для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.

| ID | Результат | Ожидаемый stdout |
|---|---|---|
| cs-ex-001 | PASS | `READY\n` |
| cs-ex-002 | PASS | `ONLINE\nSYSTEM OK\n` |
| cs-ex-003 | PASS | `75\n45\n` |
| cs-ex-004 | PASS | `90\n12\n` |
| cs-ex-005 | PASS | `A7\n85\nTrue\n` |
| cs-ex-006 | PASS | `1.5\nFalse\n` |
| cs-ex-007 | PASS | `75\n` |
| cs-ex-008 | PASS | `4\n3\n` |
| cs-ex-009 | PASS | `True\nFalse\n` |
| cs-ex-010 | PASS | `False\nTrue\n` |
| cs-ex-011 | PASS | `CLOSED\n` |
| cs-ex-012 | PASS | `BOOST\n` |
| cs-ex-013 | PASS | `Robot R2: 64% charged\n` |
| cs-ex-014 | PASS | `DELTA (5)\n` |
| cs-ex-015 | PASS | `5\n4\n3\n2\n1\nLAUNCH\n` |
| cs-ex-016 | PASS | `1 OK\n2 OK\n3 CHECK\n4 OK\n5 OK\n6 CHECK\n7 OK\n8 OK\n9 CHECK\n10 OK\n11 OK\n12 CHECK\n` |
| cs-ex-017 | PASS | `70\n40\n10\n` |
| cs-ex-018 | PASS | `10\n` |
| cs-ex-019 | PASS | `145\n4\n` |
| cs-ex-020 | PASS | `Day 4: -3\n` |
| cs-ex-021 | PASS | `70\n35\n45\n` |
| cs-ex-022 | PASS | `90\n100\n0\n` |
| cs-ex-023 | PASS | `3\nB2\nC3\nD4\n` |
| cs-ex-024 | PASS | `3\n80\n60\n95\n` |
| cs-ex-025 | PASS | `35\n0\n` |
| cs-ex-026 | PASS | `SOS: 3\n` |
| cs-ex-027 | PASS | `A7 has 80\nB2 has 35\n` |
| cs-ex-028 | PASS | `20\n0\n` |
| cs-ex-029 | PASS | `3\n` |
| cs-ex-030 | PASS | `100\n0\n60\n` |
| cs-ex-031 | PASS | `A7: 80\n` |
| cs-ex-032 | PASS | `A7: 40\nB2: 100\n` |
| cs-ex-033 | PASS | `21 C\n45 %\n` |
| cs-ex-034 | PASS | `50\n` |
| cs-ex-035 | PASS | `Sum: 75\nDamaged: 1\n` |
| cs-ex-036 | PASS | `10\nBlock 2 is damaged\n30\n` |
| cs-ex-037 | PASS | `60\n80\n95\n` |
| cs-ex-038 | PASS | `ANTENNA\nBOLT\nGEAR\n` |
| cs-ex-039 | PASS | `True\nFalse\nFalse\n2\n` |
| cs-ex-040 | PASS | `True\nFalse\nTrue\nFalse\nEnergy: 10\nBolts: 2\n` |
| cs-ex-041 | PASS | `OK\nOK\nNO\nbolt: 3\n` |
| cs-ex-042 | PASS | `OK\nBAD AMOUNT\nBAD COMMAND\nBAD AMOUNT\nBAD COMMAND\nOK\nbolt: 3\n` |
| cs-ex-043 | PASS | `LOW STOCK\ngear: 4\nwire: 2\n` |
| cs-ex-044 | PASS | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` |
| cs-ex-045 | PASS | `Настраиваем сигнал Дельты. Частота от 1 до 10.\nПриёмник готов к поиску.\n` |
| cs-ex-046 | PASS | `RIGHT\nRIGHT\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` |
| cs-ex-046/turn | PASS | `RIGHT\nRIGHT\nDOWN\nDOWN\nTAKE\n` |
| cs-ex-046/wall | PASS | `RIGHT\nDOWN\nDOWN\nRIGHT\nRIGHT\nRIGHT\nTAKE\n` |
| int-ex-001 | PASS | `4\n100\n` |
| int-ex-001/other-data | PASS | `7\n100\n` |
| int-ex-002 | PASS | `30\n45\n` |
| int-ex-002/other-data | PASS | `10\n15\n` |
| int-ex-003 | PASS | `20\n` |
| int-ex-003/other-data | PASS | `0\n` |
| int-ex-004 | PASS | `5\n` |
| int-ex-004/other-data | PASS | `13\n` |
| int-ex-005 | PASS | `True\n` |
| int-ex-005/other-data | PASS | `False\n` |
| int-ex-006 | PASS | `True\nFalse\n` |
| int-ex-006/other-data | PASS | `True\nTrue\n` |
| int-ex-007 | PASS | `15\n` |
| int-ex-007/other-data | PASS | `1\n` |
| int-ex-008 | PASS | `42\n` |
| int-ex-008/other-data | PASS | `200\n` |
| int-ex-009 | PASS | `30\n40\n` |
| int-ex-009/other-data | PASS | `5\n15\n` |
| int-ex-010 | PASS | `100\n75\n` |
| int-ex-010/other-data | PASS | `100\n0\n` |
| jun-ex-001 | PASS | `north     12.5\neast       7.3\n` |
| jun-ex-001/other-data | PASS | `north    100.0\neast       0.0\n` |
| jun-ex-002 | PASS | `02:05\n` |
| jun-ex-002/other-data | PASS | `10:00\n` |
| jun-ex-003 | PASS | `18\n` |
| jun-ex-003/other-data | PASS | `13\n` |
| jun-ex-004 | PASS | `15\n8\nLow: 2\n` |
| jun-ex-004/other-data | PASS | `5\nLow: 1\n` |
| jun-ex-005 | PASS | `3.5\n` |
| jun-ex-005/other-data | PASS | `1.75\n` |
| jun-ex-006 | PASS | `Sum: 19\nSkipped: 1\n` |
| jun-ex-006/other-data | PASS | `Sum: 5\nSkipped: 2\n` |
| jun-ex-007 | PASS | `3000000000\n` |
| jun-ex-007/other-data | PASS | `4000000000\n` |
| jun-ex-008 | PASS | `0.3\n` |
| jun-ex-008/other-data | PASS | `0.7\n` |
| jun-ex-009 | PASS | `21\nno data\n0\n` |
| jun-ex-009/other-data | PASS | `no data\n5\n` |
| jun-ex-010 | PASS | `15\n` |
| jun-ex-010/other-data | PASS | `7.5\n` |
| jun-ex-011 | PASS | `FULL\nNORMAL\nECO\nOFF\n` |
| jun-ex-011/other-data | PASS | `ECO\nFULL\n` |
| jun-ex-012 | PASS | `? jump\n1\n` |
| jun-ex-012/other-data | PASS | `-1\n` |
| jun-ex-013 | PASS | `bolt, nut, wire\n` |
| jun-ex-013/other-data | PASS | `gear, lamp\n` |
| jun-ex-014 | PASS | `no power\ndoor: stuck\nErrors: 2\n` |
| jun-ex-014/other-data | PASS | `door: stuck\nErrors: 1\n` |
| jun-ex-015 | PASS | `####\n####\n` |
| jun-ex-015/other-data | PASS | `##\n##\n` |
| jun-ex-016 | PASS | `7: 0 and 2\n` |
| jun-ex-016/other-data | PASS | `1: 0 and 1\n5: 2 and 3\n` |
| jun-ex-017 | PASS | `1\n` |
| jun-ex-017/other-data | PASS | `0\n` |
| jun-ex-018 | PASS | `12\n` |
| jun-ex-018/other-data | PASS | `8\n` |
| jun-ex-019 | PASS | `3\n` |
| jun-ex-019/other-data | PASS | `5\n` |
| jun-ex-020 | PASS | `0: 9\n1: 13\n2: 3\nMax: 1\n` |
| jun-ex-020/other-data | PASS | `0: 11\n1: 4\nMax: 0\n` |
| jun-ex-021 | PASS | `2..9\n` |
| jun-ex-021/other-data | PASS | `-5..-3\n` |
| jun-ex-022 | PASS | `True\nFalse\nTrue\n0\n` |
| jun-ex-022/other-data | PASS | `False\nTrue\n35\n` |
| jun-ex-023 | PASS | `2\n15 5\n` |
| jun-ex-023/other-data | PASS | `1\n49 10 7\n` |
| jun-ex-024 | PASS | `B2 C3 A7\n` |
| jun-ex-024/other-data | PASS | `F6 E5 D4\n` |
| jun-ex-025 | PASS | `7\n4\nUnique: 3\n` |
| jun-ex-025/other-data | PASS | `3\nUnique: 3\n` |
| jun-ex-026 | PASS | `OK\nBROKEN\nBROKEN\n` |
| jun-ex-026/other-data | PASS | `BROKEN\nOK\nOK\n` |
| jun-ex-027 | PASS | `1. gate\n2. lamp\n3. door\n` |
| jun-ex-027/other-data | PASS | `1. wire\n2. nut\n` |
| jun-ex-028 | PASS | `15\n100\n0\n` |
| jun-ex-028/other-data | PASS | `50\n99\n` |
| jun-ex-029 | PASS | `deliver\nrepair\nwait\n` |
| jun-ex-029/other-data | PASS | `wait\nrepair\n` |
| jun-ex-030 | PASS | `A7: 20\nT1: 35\n` |
| jun-ex-030/other-data | PASS | `A7: 20\nT9: 24\n` |
| jun-ex-031 | PASS | `ALARM 75\nOK 2\n` |
| jun-ex-031/other-data | PASS | `ALARM 6\nOK 60\n` |
| jun-ex-032 | PASS | `--- report ---\nBolts: 40\nSigned: Kai\n--- report ---\nGates closed\nSigned: Kai\n` |
| jun-ex-032/other-data | PASS | `--- report ---\nBolts: 40\nSigned: Mira\n--- report ---\nGates closed\nSigned: Mira\n` |
| jun-ex-033 | PASS | `Closed: 2\n` |
| jun-ex-034 | PASS | `Opening\nOpen\nClosed\nOpening\n` |
| jun-ex-034/other-data | PASS | `Broken\nBroken\nBroken\nBroken\n` |
| jun-ex-035 | PASS | `Loaded 20\nRejected 0\nRejected 51\n` |
| jun-ex-035/other-data | PASS | `Loaded 1\nLoaded 50\nRejected -3\n` |
| jun-ex-036 | PASS | `Left 6\nChecked\nMissing 3\nChecked\n` |
| jun-ex-036/other-data | PASS | `Missing 1\nChecked\nLeft 0\nChecked\n` |
| jun-ex-037 | PASS | `5\n15\n40\n` |
| jun-ex-037/other-data | PASS | `5\n` |
| jun-ex-038 | PASS | `north: 12\nwest: 6\neast: 4\n` |
| jun-ex-038/other-data | PASS | `dock: 10\neast: 2\n` |
| jun-ex-039 | PASS | `1 gate Done\n2: Wrong order\n` |
| jun-ex-039/other-data | PASS | `...\n1 gate InWork\n2: Wrong order\n` |
| jun-ex-040 | PASS | `Added 1\nInWork\nNot found\nWrong order\nDone\nUnknown command\n` |
| jun-ex-040/other-data | PASS | `Added 1\nAdded 2\nWrong order\nInWork\nUnknown command\n` |
| jun-ex-041 | PASS | `New: 2\nInWork: 1\nDone: 1\nReady: 25%\n` |
| jun-ex-041/other-data | PASS | `InWork: 1\nDone: 2\nReady: 66%\n` |

Итог: **149/149**.

Повторить: `npm run content:verify-dotnet`.