# CF-202 — .NET эталонные решения

Проверено: 2026-12-21T14:45:10.157Z. Цель: .NET 10, отдельный временный console-проект для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.

| ID | Результат | Ожидаемый stdout |
|---|---|---|
| cs-ex-001 | PASS | `READY\n` |
| cs-ex-002 | PASS | `ONLINE\nSYSTEM OK\n` |
| cs-ex-003 | PASS | `75\n` |
| cs-ex-004 | PASS | `35\n` |
| cs-ex-005 | PASS | `A7\n80\nTrue\n` |
| cs-ex-006 | PASS | `2.5\n` |
| cs-ex-007 | PASS | `65\n` |
| cs-ex-008 | PASS | `3\n` |
| cs-ex-009 | PASS | `True\n` |
| cs-ex-010 | PASS | `False\n` |
| cs-ex-011 | PASS | `OPEN\nCLOSED\n` |
| cs-ex-012 | PASS | `ECO\nNORMAL\n` |
| cs-ex-013 | PASS | `Robot: R2\n` |
| cs-ex-014 | PASS | `Route Delta: 5\nBackup signal length: 0\n` |
| cs-ex-015 | PASS | `1\n2\n3\n4\n` |
| cs-ex-016 | PASS | `15\n1\n` |
| cs-ex-017 | PASS | `3\n2\n1\n` |
| cs-ex-018 | PASS | `3\n` |
| cs-ex-019 | PASS | `15\n0\n` |
| cs-ex-020 | PASS | `-2\n-4\n` |
| cs-ex-021 | PASS | `42\n0\n7\n` |
| cs-ex-022 | PASS | `0\n0\n40\n100\n100\n` |
| cs-ex-023 | PASS | `2\nBolt\nGear\n` |
| cs-ex-024 | PASS | `2\n4\n7\n0\n` |
| cs-ex-025 | PASS | `4\n0\n` |
| cs-ex-026 | PASS | `2\n1\n0\n` |
| cs-ex-027 | PASS | `30\n` |
| cs-ex-028 | PASS | `10\n20\n` |
| cs-ex-029 | PASS | `25\n` |
| cs-ex-030 | PASS | `0\n100\n` |
| cs-ex-031 | PASS | `60\n` |
| cs-ex-032 | PASS | `100\n` |
| cs-ex-033 | PASS | `12\n` |
| cs-ex-034 | PASS | `3\n8\n` |
| cs-ex-035 | PASS | `42\nINVALID\nINVALID\n` |
| cs-ex-036 | PASS | `INVALID\n` |
| cs-ex-037 | PASS | `3\n5\n` |
| cs-ex-038 | PASS | `M1\nM2\n` |
| cs-ex-039 | PASS | `5\n5\n5\n8\n` |
| cs-ex-040 | PASS | `Energy: 75\n` |

Итог: **40/40**.

Повторить: `npm run content:verify-dotnet`.