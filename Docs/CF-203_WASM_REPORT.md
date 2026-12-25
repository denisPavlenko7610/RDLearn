# CF-203 — C# эталоны в браузерном WASM runner

Проверено: 2026-12-25T20:52:12.149Z. Microsoft Edge headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 10); нормализованы только CRLF/LF.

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
| cs-ex-021 | PASS | passed | `42\n0\n7\n` | `42\n0\n7\n` |
| cs-ex-022 | PASS | passed | `0\n0\n40\n100\n100\n` | `0\n0\n40\n100\n100\n` |
| cs-ex-023 | PASS | passed | `2\nBolt\nGear\n` | `2\nBolt\nGear\n` |
| cs-ex-024 | PASS | passed | `2\n4\n7\n0\n` | `2\n4\n7\n0\n` |
| cs-ex-025 | PASS | passed | `4\n0\n` | `4\n0\n` |
| cs-ex-026 | PASS | passed | `2\n1\n0\n` | `2\n1\n0\n` |
| cs-ex-027 | PASS | passed | `30\n` | `30\n` |
| cs-ex-028 | PASS | passed | `10\n20\n` | `10\n20\n` |
| cs-ex-029 | PASS | passed | `25\n` | `25\n` |
| cs-ex-030 | PASS | passed | `0\n100\n` | `0\n100\n` |
| cs-ex-031 | PASS | passed | `60\n` | `60\n` |
| cs-ex-032 | PASS | passed | `100\n` | `100\n` |
| cs-ex-033 | PASS | passed | `12\n` | `12\n` |
| cs-ex-034 | PASS | passed | `3\n8\n` | `3\n8\n` |
| cs-ex-035 | PASS | passed | `42\nINVALID\nINVALID\n` | `42\nINVALID\nINVALID\n` |
| cs-ex-036 | PASS | passed | `INVALID\n` | `INVALID\n` |
| cs-ex-037 | PASS | passed | `3\n5\n` | `3\n5\n` |
| cs-ex-038 | PASS | passed | `M1\nM2\n` | `M1\nM2\n` |
| cs-ex-039 | PASS | passed | `5\n5\n5\n8\n` | `5\n5\n5\n8\n` |
| cs-ex-040 | PASS | passed | `Energy: 75\n` | `Energy: 75\n` |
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

Итог: **50/50**.

Повторить: `npm run content:verify-wasm` (нужны отчёт CF-202 и браузер: Microsoft Edge на Windows, Chromium из Playwright на других системах).