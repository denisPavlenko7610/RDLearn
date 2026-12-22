# CF-203 — C# эталоны в браузерном WASM runner

Проверено: 2026-12-21T14:45:28.921Z. Microsoft Edge headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 10); нормализованы только CRLF/LF.

| ID | Результат | Статус runner | Ожидалось | Получено |
|---|---|---|---|---|
| cs-ex-001 | PASS | passed | `READY\n` | `READY\n` |
| cs-ex-002 | PASS | passed | `ONLINE\nSYSTEM OK\n` | `ONLINE\nSYSTEM OK\n` |
| cs-ex-003 | PASS | passed | `75\n` | `75\n` |
| cs-ex-004 | PASS | passed | `35\n` | `35\n` |
| cs-ex-005 | PASS | passed | `A7\n80\nTrue\n` | `A7\n80\nTrue\n` |
| cs-ex-006 | PASS | passed | `2.5\n` | `2.5\n` |
| cs-ex-007 | PASS | passed | `65\n` | `65\n` |
| cs-ex-008 | PASS | passed | `3\n` | `3\n` |
| cs-ex-009 | PASS | passed | `True\n` | `True\n` |
| cs-ex-010 | PASS | passed | `False\n` | `False\n` |
| cs-ex-011 | PASS | passed | `OPEN\nCLOSED\n` | `OPEN\nCLOSED\n` |
| cs-ex-012 | PASS | passed | `ECO\nNORMAL\n` | `ECO\nNORMAL\n` |
| cs-ex-013 | PASS | passed | `Robot: R2\n` | `Robot: R2\n` |
| cs-ex-014 | PASS | passed | `Route Delta: 5\nBackup signal length: 0\n` | `Route Delta: 5\nBackup signal length: 0\n` |
| cs-ex-015 | PASS | passed | `1\n2\n3\n4\n` | `1\n2\n3\n4\n` |
| cs-ex-016 | PASS | passed | `15\n1\n` | `15\n1\n` |
| cs-ex-017 | PASS | passed | `3\n2\n1\n` | `3\n2\n1\n` |
| cs-ex-018 | PASS | passed | `3\n` | `3\n` |
| cs-ex-019 | PASS | passed | `15\n0\n` | `15\n0\n` |
| cs-ex-020 | PASS | passed | `-2\n-4\n` | `-2\n-4\n` |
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

Итог: **40/40**.

Повторить: `npm run content:verify-wasm` (требуется установленный Microsoft Edge и отчёт CF-202).