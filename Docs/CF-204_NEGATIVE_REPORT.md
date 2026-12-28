# CF-204 — Отклонение неверных решений

Проверено: 2026-12-28T14:34:36.288Z. Для каждого задания отправлен C# вариант, печатающий уникальную строку `INTENTIONALLY_WRONG_<ID>`. Ожидаемый вывод задания при этом не менялся; production runner обязан вернуть `failed-tests`.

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
| int-ex-011 | REJECTED | failed-tests | `ok\ncheck\ncheck\n` | `INTENTIONALLY_WRONG_int-ex-011\n` |
| int-ex-012 | REJECTED | failed-tests | `30\ngap\ngap\n5\n` | `INTENTIONALLY_WRONG_int-ex-012\n` |
| int-ex-013 | REJECTED | failed-tests | `North: 11-22\nSouth: no phone\nHarbor: no phone\n` | `INTENTIONALLY_WRONG_int-ex-013\n` |
| int-ex-014 | REJECTED | failed-tests | `north N1\nmissing name\nmissing code\n` | `INTENTIONALLY_WRONG_int-ex-014\n` |
| int-ex-015 | REJECTED | failed-tests | `A7: True\nB2: False\nC3: False\nD4: False\n` | `INTENTIONALLY_WRONG_int-ex-015\n` |
| int-ex-016 | REJECTED | failed-tests | `commands: send, list\nmira <- 2\nlisting\nerror\nerror\n` | `INTENTIONALLY_WRONG_int-ex-016\n` |
| int-ex-017 | REJECTED | failed-tests | `closed\nslow\nopen\nclosed\n` | `INTENTIONALLY_WRONG_int-ex-017\n` |
| int-ex-018 | REJECTED | failed-tests | `40\n25\n50\n10\n` | `INTENTIONALLY_WRONG_int-ex-018\n` |
| int-ex-019 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_int-ex-019\n` |
| int-ex-020 | REJECTED | failed-tests | `Order { Item = lamp, Amount = 3 }\nbad amount 0\nbad amount 11\n` | `INTENTIONALLY_WRONG_int-ex-020\n` |
| int-ex-021 | REJECTED | failed-tests | `ok ok ok\n7 7 7\nTrue True True\n` | `INTENTIONALLY_WRONG_int-ex-021\n` |
| int-ex-022 | REJECTED | failed-tests | `42\n-1\nren\n` | `INTENTIONALLY_WRONG_int-ex-022\n` |
| int-ex-023 | REJECTED | failed-tests | `41\nA7\n` | `INTENTIONALLY_WRONG_int-ex-023\n` |
| int-ex-024 | REJECTED | failed-tests | `30 40 50\none two\n` | `INTENTIONALLY_WRONG_int-ex-024\n` |
| int-ex-025 | REJECTED | failed-tests | `15\niona\n` | `INTENTIONALLY_WRONG_int-ex-025\n` |
| int-ex-026 | REJECTED | failed-tests | `9 fire\n2 air\n2 door\n` | `INTENTIONALLY_WRONG_int-ex-026\n` |
| int-ex-027 | REJECTED | failed-tests | `65\n90\n` | `INTENTIONALLY_WRONG_int-ex-027\n` |
| int-ex-028 | REJECTED | failed-tests | `A7\n` | `INTENTIONALLY_WRONG_int-ex-028\n` |
| int-ex-029 | REJECTED | failed-tests | `True\nFalse\n1\n` | `INTENTIONALLY_WRONG_int-ex-029\n` |
| int-ex-030 | REJECTED | failed-tests | `True\nFalse\nid changed\nCrate { Id = 1, Weight = 25 }\n` | `INTENTIONALLY_WRONG_int-ex-030\n` |
| int-ex-031 | REJECTED | failed-tests | `silent: 2\nstrangers: 1\n4 3\n` | `INTENTIONALLY_WRONG_int-ex-031\n` |
| int-ex-032 | REJECTED | failed-tests | `allowed\npartial\ndenied\n` | `INTENTIONALLY_WRONG_int-ex-032\n` |
| int-ex-033 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_int-ex-033\n` |
| int-ex-034 | REJECTED | failed-tests | `5\n` | `INTENTIONALLY_WRONG_int-ex-034\n` |
| int-ex-035 | REJECTED | failed-tests | `10\n15\n35\n15\n18\n` | `INTENTIONALLY_WRONG_int-ex-035\n` |
| int-ex-036 | REJECTED | failed-tests | `5\n12\nerror\nerror\n` | `INTENTIONALLY_WRONG_int-ex-036\n` |
| int-ex-037 | REJECTED | failed-tests | `a7: 3\nb2: 1\n` | `INTENTIONALLY_WRONG_int-ex-037\n` |
| int-ex-038 | REJECTED | failed-tests | `1 2\n` | `INTENTIONALLY_WRONG_int-ex-038\n` |
| int-ex-039 | REJECTED | failed-tests | `iona: 1\nmira: 1\nren: 3\n` | `INTENTIONALLY_WRONG_int-ex-039\n` |
| int-ex-040 | REJECTED | failed-tests | `already waiting\nserved mira\n2\nserved ren\nserved mira\nnobody\n` | `INTENTIONALLY_WRONG_int-ex-040\n` |
| int-ex-041 | REJECTED | failed-tests | `signal 1\nsignal 2\nsignal 3\n6\n` | `INTENTIONALLY_WRONG_int-ex-041\n` |
| int-ex-042 | REJECTED | failed-tests | `10\ninf\n11\n?\n3\n` | `INTENTIONALLY_WRONG_int-ex-042\n` |
| int-ex-043 | REJECTED | failed-tests | `160\n100\n80\n` | `INTENTIONALLY_WRONG_int-ex-043\n` |
| int-ex-044 | REJECTED | failed-tests | `A7: True True\nB2: False True\nC3: False True\n` | `INTENTIONALLY_WRONG_int-ex-044\n` |
| int-ex-045 | REJECTED | failed-tests | `0: north\n1: south\n2: harbor\n` | `INTENTIONALLY_WRONG_int-ex-045\n` |
| int-ex-046 | REJECTED | failed-tests | `ping\npong\nping\nlimit reached\nlimit reached\n` | `INTENTIONALLY_WRONG_int-ex-046\n` |
| int-ex-047 | REJECTED | failed-tests | `low: 15\nlow: 10\n` | `INTENTIONALLY_WRONG_int-ex-047\n` |
| int-ex-048 | REJECTED | failed-tests | `ALARM\nnormal\nALARM\n` | `INTENTIONALLY_WRONG_int-ex-048\n` |
| int-ex-049 | REJECTED | failed-tests | `first\nthird\n` | `INTENTIONALLY_WRONG_int-ex-049\n` |
| int-ex-050 | REJECTED | failed-tests | `first 5\nall 5\nall 8\n` | `INTENTIONALLY_WRONG_int-ex-050\n` |
| int-ex-051 | REJECTED | failed-tests | `door lamp open pump\n` | `INTENTIONALLY_WRONG_int-ex-051\n` |
| int-ex-052 | REJECTED | failed-tests | `maps: Kai\nradio: Mira\nradio: Ren\nrepair: Ren\n` | `INTENTIONALLY_WRONG_int-ex-052\n` |
| int-ex-053 | REJECTED | failed-tests | `high cable\nhigh fire\nmedium air\nlow door\n` | `INTENTIONALLY_WRONG_int-ex-053\n` |
| int-ex-054 | REJECTED | failed-tests | `1/3: iona kai\n3/3: sam\n9/3:\n` | `INTENTIONALLY_WRONG_int-ex-054\n` |
| int-ex-055 | REJECTED | failed-tests | `South pump x3\nNorth door x2\n` | `INTENTIONALLY_WRONG_int-ex-055\n` |
| int-ex-056 | REJECTED | failed-tests | `28\n` | `INTENTIONALLY_WRONG_int-ex-056\n` |
| int-ex-057 | REJECTED | failed-tests | `B2 -> Harbor\nA7 -> Tower\nB2 -> Depot\n` | `INTENTIONALLY_WRONG_int-ex-057\n` |
| int-ex-058 | REJECTED | failed-tests | `Harbor: 45\nNorth: 15\nGarden: 0\nSouth: 0\n` | `INTENTIONALLY_WRONG_int-ex-058\n` |
| int-ex-059 | REJECTED | failed-tests | `reading S1\nreading S2\nmax 100\nmin 98\n` | `INTENTIONALLY_WRONG_int-ex-059\n` |
| int-ex-060 | REJECTED | failed-tests | `read ' ok '\n> ok\nread ''\nread 'low'\n> low\nread 'stop'\n` | `INTENTIONALLY_WRONG_int-ex-060\n` |
| int-ex-061 | REJECTED | failed-tests | `gate is closed\nFormatException\n` | `INTENTIONALLY_WRONG_int-ex-061\n` |
| int-ex-062 | REJECTED | failed-tests | `level 2\nbad digit\nalone\n` | `INTENTIONALLY_WRONG_int-ex-062\n` |
| int-ex-063 | REJECTED | failed-tests | `retry\nnot found\nstop: code 403\n` | `INTENTIONALLY_WRONG_int-ex-063\n` |
| int-ex-064 | REJECTED | failed-tests | `retry 1\nretry 2\ndata\nretry 1\nretry 2\nfailed: timeout\nfailed: wrong password\n` | `INTENTIONALLY_WRONG_int-ex-064\n` |
| int-ex-065 | REJECTED | failed-tests | `0\n1\n2\n` | `INTENTIONALLY_WRONG_int-ex-065\n` |
| int-ex-066 | REJECTED | failed-tests | `lamp closed\nerror: radio is stuck\npower closed\n` | `INTENTIONALLY_WRONG_int-ex-066\n` |
| int-ex-067 | REJECTED | failed-tests | `open\ntook 2\nclose\nopen\nclose\nno cocoa\n` | `INTENTIONALLY_WRONG_int-ex-067\n` |
| int-ex-068 | REJECTED | failed-tests | `night\nalarm\nnight\nday\n` | `INTENTIONALLY_WRONG_int-ex-068\n` |
| int-ex-069 | REJECTED | failed-tests | `accepted\nshort name; bad floor; bad mail\nbad floor\n` | `INTENTIONALLY_WRONG_int-ex-069\n` |
| int-ex-070 | REJECTED | failed-tests | `checking 40\npower 40\nerror: not a number\nchecking 250\nerror: too much\n` | `INTENTIONALLY_WRONG_int-ex-070\n` |
| int-ex-071 | REJECTED | failed-tests | `45\n` | `INTENTIONALLY_WRONG_int-ex-071\n` |
| int-ex-072 | REJECTED | failed-tests | `False\nTrue\n5\n` | `INTENTIONALLY_WRONG_int-ex-072\n` |
| int-ex-073 | REJECTED | failed-tests | `ask north\nask south\nsouth: 7\nnorth: 3\ntotal 10\n` | `INTENTIONALLY_WRONG_int-ex-073\n` |
| int-ex-074 | REJECTED | failed-tests | `load north\nload south\n40 40 40\n` | `INTENTIONALLY_WRONG_int-ex-074\n` |
| int-ex-075 | REJECTED | failed-tests | `1749\nharbor\n` | `INTENTIONALLY_WRONG_int-ex-075\n` |
| int-ex-076 | REJECTED | failed-tests | `all clear\nno answer\n` | `INTENTIONALLY_WRONG_int-ex-076\n` |
| int-ex-077 | REJECTED | failed-tests | `part 1\npart 2\ncancelled\n` | `INTENTIONALLY_WRONG_int-ex-077\n` |
| int-ex-078 | REJECTED | failed-tests | `3 False\n5 True\n` | `INTENTIONALLY_WRONG_int-ex-078\n` |
| int-ex-079 | REJECTED | failed-tests | `saved\nfailed: empty name\n` | `INTENTIONALLY_WRONG_int-ex-079\n` |
| int-ex-080 | REJECTED | failed-tests | `ok: 2\nno link: south\nno link: tower\n` | `INTENTIONALLY_WRONG_int-ex-080\n` |
| int-ex-081 | REJECTED | failed-tests | `PASS Cool_StopsAtZero 0\nPASS Cool_Subtracts 7\n` | `INTENTIONALLY_WRONG_int-ex-081\n` |
| int-ex-082 | REJECTED | failed-tests | `PASS\nFAIL: no exception\nFAIL: InvalidOperationException\n` | `INTENTIONALLY_WRONG_int-ex-082\n` |
| int-ex-083 | REJECTED | failed-tests | `4/4\n` | `INTENTIONALLY_WRONG_int-ex-083\n` |
| int-ex-084 | REJECTED | failed-tests | `Good: 3/3\nBroken: 2/3\n` | `INTENTIONALLY_WRONG_int-ex-084\n` |
| int-ex-085 | REJECTED | failed-tests | `2\n0\n1\n0\n` | `INTENTIONALLY_WRONG_int-ex-085\n` |
| int-ex-086 | REJECTED | failed-tests | `-\n-\nab\nabc\nabc\n` | `INTENTIONALLY_WRONG_int-ex-086\n` |
| int-ex-087 | REJECTED | failed-tests | `1/5: False\n1/6: True\n1/9: False\n2/7: True\n` | `INTENTIONALLY_WRONG_int-ex-087\n` |
| int-ex-088 | REJECTED | failed-tests | `True after 1\nTrue after 3\nFalse after 3\n` | `INTENTIONALLY_WRONG_int-ex-088\n` |
| int-ex-089 | REJECTED | failed-tests | `north 210\nsouth 310\nharbor 410\n` | `INTENTIONALLY_WRONG_int-ex-089\n` |
| int-ex-090 | REJECTED | failed-tests | `no link\ncharge\ntoo heavy\ngo\n` | `INTENTIONALLY_WRONG_int-ex-090\n` |
| int-ex-091 | REJECTED | failed-tests | `north 30\nsouth 45\nleader: south\n` | `INTENTIONALLY_WRONG_int-ex-091\n` |
| int-ex-092 | REJECTED | failed-tests | `lamp=5, pump=30\n2 items, 35\n` | `INTENTIONALLY_WRONG_int-ex-092\n` |
| int-ex-093 | REJECTED | failed-tests | `1. running low\n2. not enough\nmessages: 2\n` | `INTENTIONALLY_WRONG_int-ex-093\n` |
| int-ex-094 | REJECTED | failed-tests | `blue\nru\nnot set\n` | `INTENTIONALLY_WRONG_int-ex-094\n` |
| int-ex-095 | REJECTED | failed-tests | `30\n25\n60\n` | `INTENTIONALLY_WRONG_int-ex-095\n` |
| int-ex-096 | REJECTED | failed-tests | `loading a\na: A\nloading b\nb: B\na: A\nloading none\nnone: empty\nnone: empty\na: A\n` | `INTENTIONALLY_WRONG_int-ex-096\n` |
| int-ex-097 | REJECTED | failed-tests | `first: ready\nsecond: ready\nfirst: ready\nsecond: no cocoa\n` | `INTENTIONALLY_WRONG_int-ex-097\n` |
| int-ex-098 | REJECTED | failed-tests | `configured\nsettings created\nFalse\nTrue\nNorth\n` | `INTENTIONALLY_WRONG_int-ex-098\n` |
| int-ex-099 | REJECTED | failed-tests | `North: 50\nSouth: silent\nHarbor: 60\n` | `INTENTIONALLY_WRONG_int-ex-099\n` |
| int-ex-100 | REJECTED | failed-tests | `North 40\nTower 0\n! South: silent\n! Harbor: bad value\n! North: duplicate\n` | `INTENTIONALLY_WRONG_int-ex-100\n` |
| int-ex-101 | REJECTED | failed-tests | `low: North\naverage: 47\nsilent: South\naverage: unknown\nsilent: Island\n` | `INTENTIONALLY_WRONG_int-ex-101\n` |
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

Итог: **188/188** неверных вариантов отклонено.

Повторить: `npm run content:verify-wasm`.