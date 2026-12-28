# CF-203 — C# эталоны в браузерном WASM runner

Проверено: 2026-12-28T14:34:36.287Z. Microsoft Edge headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 10); нормализованы только CRLF/LF.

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
| int-ex-011 | PASS | passed | `ok\ncheck\ncheck\n` | `ok\ncheck\ncheck\n` |
| int-ex-012 | PASS | passed | `30\ngap\ngap\n5\n` | `30\ngap\ngap\n5\n` |
| int-ex-013 | PASS | passed | `North: 11-22\nSouth: no phone\nHarbor: no phone\n` | `North: 11-22\nSouth: no phone\nHarbor: no phone\n` |
| int-ex-014 | PASS | passed | `north N1\nmissing name\nmissing code\n` | `north N1\nmissing name\nmissing code\n` |
| int-ex-015 | PASS | passed | `A7: True\nB2: False\nC3: False\nD4: False\n` | `A7: True\nB2: False\nC3: False\nD4: False\n` |
| int-ex-016 | PASS | passed | `commands: send, list\nmira <- 2\nlisting\nerror\nerror\n` | `commands: send, list\nmira <- 2\nlisting\nerror\nerror\n` |
| int-ex-017 | PASS | passed | `closed\nslow\nopen\nclosed\n` | `closed\nslow\nopen\nclosed\n` |
| int-ex-018 | PASS | passed | `40\n25\n50\n10\n` | `40\n25\n50\n10\n` |
| int-ex-019 | PASS | passed | `2\n` | `2\n` |
| int-ex-020 | PASS | passed | `Order { Item = lamp, Amount = 3 }\nbad amount 0\nbad amount 11\n` | `Order { Item = lamp, Amount = 3 }\nbad amount 0\nbad amount 11\n` |
| int-ex-021 | PASS | passed | `ok ok ok\n7 7 7\nTrue True True\n` | `ok ok ok\n7 7 7\nTrue True True\n` |
| int-ex-022 | PASS | passed | `42\n-1\nren\n` | `42\n-1\nren\n` |
| int-ex-023 | PASS | passed | `41\nA7\n` | `41\nA7\n` |
| int-ex-024 | PASS | passed | `30 40 50\none two\n` | `30 40 50\none two\n` |
| int-ex-025 | PASS | passed | `15\niona\n` | `15\niona\n` |
| int-ex-026 | PASS | passed | `9 fire\n2 air\n2 door\n` | `9 fire\n2 air\n2 door\n` |
| int-ex-027 | PASS | passed | `65\n90\n` | `65\n90\n` |
| int-ex-028 | PASS | passed | `A7\n` | `A7\n` |
| int-ex-029 | PASS | passed | `True\nFalse\n1\n` | `True\nFalse\n1\n` |
| int-ex-030 | PASS | passed | `True\nFalse\nid changed\nCrate { Id = 1, Weight = 25 }\n` | `True\nFalse\nid changed\nCrate { Id = 1, Weight = 25 }\n` |
| int-ex-031 | PASS | passed | `silent: 2\nstrangers: 1\n4 3\n` | `silent: 2\nstrangers: 1\n4 3\n` |
| int-ex-032 | PASS | passed | `allowed\npartial\ndenied\n` | `allowed\npartial\ndenied\n` |
| int-ex-033 | PASS | passed | `2\n` | `2\n` |
| int-ex-034 | PASS | passed | `5\n` | `5\n` |
| int-ex-035 | PASS | passed | `10\n15\n35\n15\n18\n` | `10\n15\n35\n15\n18\n` |
| int-ex-036 | PASS | passed | `5\n12\nerror\nerror\n` | `5\n12\nerror\nerror\n` |
| int-ex-037 | PASS | passed | `a7: 3\nb2: 1\n` | `a7: 3\nb2: 1\n` |
| int-ex-038 | PASS | passed | `1 2\n` | `1 2\n` |
| int-ex-039 | PASS | passed | `iona: 1\nmira: 1\nren: 3\n` | `iona: 1\nmira: 1\nren: 3\n` |
| int-ex-040 | PASS | passed | `already waiting\nserved mira\n2\nserved ren\nserved mira\nnobody\n` | `already waiting\nserved mira\n2\nserved ren\nserved mira\nnobody\n` |
| int-ex-041 | PASS | passed | `signal 1\nsignal 2\nsignal 3\n6\n` | `signal 1\nsignal 2\nsignal 3\n6\n` |
| int-ex-042 | PASS | passed | `10\ninf\n11\n?\n3\n` | `10\ninf\n11\n?\n3\n` |
| int-ex-043 | PASS | passed | `160\n100\n80\n` | `160\n100\n80\n` |
| int-ex-044 | PASS | passed | `A7: True True\nB2: False True\nC3: False True\n` | `A7: True True\nB2: False True\nC3: False True\n` |
| int-ex-045 | PASS | passed | `0: north\n1: south\n2: harbor\n` | `0: north\n1: south\n2: harbor\n` |
| int-ex-046 | PASS | passed | `ping\npong\nping\nlimit reached\nlimit reached\n` | `ping\npong\nping\nlimit reached\nlimit reached\n` |
| int-ex-047 | PASS | passed | `low: 15\nlow: 10\n` | `low: 15\nlow: 10\n` |
| int-ex-048 | PASS | passed | `ALARM\nnormal\nALARM\n` | `ALARM\nnormal\nALARM\n` |
| int-ex-049 | PASS | passed | `first\nthird\n` | `first\nthird\n` |
| int-ex-050 | PASS | passed | `first 5\nall 5\nall 8\n` | `first 5\nall 5\nall 8\n` |
| int-ex-051 | PASS | passed | `door lamp open pump\n` | `door lamp open pump\n` |
| int-ex-052 | PASS | passed | `maps: Kai\nradio: Mira\nradio: Ren\nrepair: Ren\n` | `maps: Kai\nradio: Mira\nradio: Ren\nrepair: Ren\n` |
| int-ex-053 | PASS | passed | `high cable\nhigh fire\nmedium air\nlow door\n` | `high cable\nhigh fire\nmedium air\nlow door\n` |
| int-ex-054 | PASS | passed | `1/3: iona kai\n3/3: sam\n9/3:\n` | `1/3: iona kai\n3/3: sam\n9/3:\n` |
| int-ex-055 | PASS | passed | `South pump x3\nNorth door x2\n` | `South pump x3\nNorth door x2\n` |
| int-ex-056 | PASS | passed | `28\n` | `28\n` |
| int-ex-057 | PASS | passed | `B2 -> Harbor\nA7 -> Tower\nB2 -> Depot\n` | `B2 -> Harbor\nA7 -> Tower\nB2 -> Depot\n` |
| int-ex-058 | PASS | passed | `Harbor: 45\nNorth: 15\nGarden: 0\nSouth: 0\n` | `Harbor: 45\nNorth: 15\nGarden: 0\nSouth: 0\n` |
| int-ex-059 | PASS | passed | `reading S1\nreading S2\nmax 100\nmin 98\n` | `reading S1\nreading S2\nmax 100\nmin 98\n` |
| int-ex-060 | PASS | passed | `read ' ok '\n> ok\nread ''\nread 'low'\n> low\nread 'stop'\n` | `read ' ok '\n> ok\nread ''\nread 'low'\n> low\nread 'stop'\n` |
| int-ex-061 | PASS | passed | `gate is closed\nFormatException\n` | `gate is closed\nFormatException\n` |
| int-ex-062 | PASS | passed | `level 2\nbad digit\nalone\n` | `level 2\nbad digit\nalone\n` |
| int-ex-063 | PASS | passed | `retry\nnot found\nstop: code 403\n` | `retry\nnot found\nstop: code 403\n` |
| int-ex-064 | PASS | passed | `retry 1\nretry 2\ndata\nretry 1\nretry 2\nfailed: timeout\nfailed: wrong password\n` | `retry 1\nretry 2\ndata\nretry 1\nretry 2\nfailed: timeout\nfailed: wrong password\n` |
| int-ex-065 | PASS | passed | `0\n1\n2\n` | `0\n1\n2\n` |
| int-ex-066 | PASS | passed | `lamp closed\nerror: radio is stuck\npower closed\n` | `lamp closed\nerror: radio is stuck\npower closed\n` |
| int-ex-067 | PASS | passed | `open\ntook 2\nclose\nopen\nclose\nno cocoa\n` | `open\ntook 2\nclose\nopen\nclose\nno cocoa\n` |
| int-ex-068 | PASS | passed | `night\nalarm\nnight\nday\n` | `night\nalarm\nnight\nday\n` |
| int-ex-069 | PASS | passed | `accepted\nshort name; bad floor; bad mail\nbad floor\n` | `accepted\nshort name; bad floor; bad mail\nbad floor\n` |
| int-ex-070 | PASS | passed | `checking 40\npower 40\nerror: not a number\nchecking 250\nerror: too much\n` | `checking 40\npower 40\nerror: not a number\nchecking 250\nerror: too much\n` |
| int-ex-071 | PASS | passed | `45\n` | `45\n` |
| int-ex-072 | PASS | passed | `False\nTrue\n5\n` | `False\nTrue\n5\n` |
| int-ex-073 | PASS | passed | `ask north\nask south\nsouth: 7\nnorth: 3\ntotal 10\n` | `ask north\nask south\nsouth: 7\nnorth: 3\ntotal 10\n` |
| int-ex-074 | PASS | passed | `load north\nload south\n40 40 40\n` | `load north\nload south\n40 40 40\n` |
| int-ex-075 | PASS | passed | `1749\nharbor\n` | `1749\nharbor\n` |
| int-ex-076 | PASS | passed | `all clear\nno answer\n` | `all clear\nno answer\n` |
| int-ex-077 | PASS | passed | `part 1\npart 2\ncancelled\n` | `part 1\npart 2\ncancelled\n` |
| int-ex-078 | PASS | passed | `3 False\n5 True\n` | `3 False\n5 True\n` |
| int-ex-079 | PASS | passed | `saved\nfailed: empty name\n` | `saved\nfailed: empty name\n` |
| int-ex-080 | PASS | passed | `ok: 2\nno link: south\nno link: tower\n` | `ok: 2\nno link: south\nno link: tower\n` |
| int-ex-081 | PASS | passed | `PASS Cool_StopsAtZero 0\nPASS Cool_Subtracts 7\n` | `PASS Cool_StopsAtZero 0\nPASS Cool_Subtracts 7\n` |
| int-ex-082 | PASS | passed | `PASS\nFAIL: no exception\nFAIL: InvalidOperationException\n` | `PASS\nFAIL: no exception\nFAIL: InvalidOperationException\n` |
| int-ex-083 | PASS | passed | `4/4\n` | `4/4\n` |
| int-ex-084 | PASS | passed | `Good: 3/3\nBroken: 2/3\n` | `Good: 3/3\nBroken: 2/3\n` |
| int-ex-085 | PASS | passed | `2\n0\n1\n0\n` | `2\n0\n1\n0\n` |
| int-ex-086 | PASS | passed | `-\n-\nab\nabc\nabc\n` | `-\n-\nab\nabc\nabc\n` |
| int-ex-087 | PASS | passed | `1/5: False\n1/6: True\n1/9: False\n2/7: True\n` | `1/5: False\n1/6: True\n1/9: False\n2/7: True\n` |
| int-ex-088 | PASS | passed | `True after 1\nTrue after 3\nFalse after 3\n` | `True after 1\nTrue after 3\nFalse after 3\n` |
| int-ex-089 | PASS | passed | `north 210\nsouth 310\nharbor 410\n` | `north 210\nsouth 310\nharbor 410\n` |
| int-ex-090 | PASS | passed | `no link\ncharge\ntoo heavy\ngo\n` | `no link\ncharge\ntoo heavy\ngo\n` |
| int-ex-091 | PASS | passed | `north 30\nsouth 45\nleader: south\n` | `north 30\nsouth 45\nleader: south\n` |
| int-ex-092 | PASS | passed | `lamp=5, pump=30\n2 items, 35\n` | `lamp=5, pump=30\n2 items, 35\n` |
| int-ex-093 | PASS | passed | `1. running low\n2. not enough\nmessages: 2\n` | `1. running low\n2. not enough\nmessages: 2\n` |
| int-ex-094 | PASS | passed | `blue\nru\nnot set\n` | `blue\nru\nnot set\n` |
| int-ex-095 | PASS | passed | `30\n25\n60\n` | `30\n25\n60\n` |
| int-ex-096 | PASS | passed | `loading a\na: A\nloading b\nb: B\na: A\nloading none\nnone: empty\nnone: empty\na: A\n` | `loading a\na: A\nloading b\nb: B\na: A\nloading none\nnone: empty\nnone: empty\na: A\n` |
| int-ex-097 | PASS | passed | `first: ready\nsecond: ready\nfirst: ready\nsecond: no cocoa\n` | `first: ready\nsecond: ready\nfirst: ready\nsecond: no cocoa\n` |
| int-ex-098 | PASS | passed | `configured\nsettings created\nFalse\nTrue\nNorth\n` | `configured\nsettings created\nFalse\nTrue\nNorth\n` |
| int-ex-099 | PASS | passed | `North: 50\nSouth: silent\nHarbor: 60\n` | `North: 50\nSouth: silent\nHarbor: 60\n` |
| int-ex-100 | PASS | passed | `North 40\nTower 0\n! South: silent\n! Harbor: bad value\n! North: duplicate\n` | `North 40\nTower 0\n! South: silent\n! Harbor: bad value\n! North: duplicate\n` |
| int-ex-101 | PASS | passed | `low: North\naverage: 47\nsilent: South\naverage: unknown\nsilent: Island\n` | `low: North\naverage: 47\nsilent: South\naverage: unknown\nsilent: Island\n` |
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

Итог: **188/188**.

Повторить: `npm run content:verify-wasm` (нужны отчёт CF-202 и браузер: Microsoft Edge на Windows, Chromium из Playwright на других системах).