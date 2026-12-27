# CF-202 — .NET эталонные решения

Проверено: 2026-12-26T18:33:15.974Z. Цель: .NET 10, отдельный временный console-проект для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.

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

Итог: **68/68**.

Повторить: `npm run content:verify-dotnet`.