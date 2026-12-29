# CF-202 — .NET эталонные решения

Проверено: 2026-12-29T11:47:46.415Z. Цель: .NET 10, отдельный временный console-проект для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.

| ID | Результат | Ожидаемый stdout |
|---|---|---|
| adv-ex-019 | PASS | `99,0,12,42\n` |
| adv-ex-019/other-range | PASS | `5,6,0,8,9\n` |
| adv-ex-020 | PASS | `19\n` |
| adv-ex-020/empty-at-end | PASS | `0\n` |
| adv-ex-020/one-reading | PASS | `99\n` |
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
| cs-ex-047 | PASS | `2700\n` |
| cs-ex-047/other-data | PASS | `3700\n` |
| cs-ex-048 | PASS | `5\n100\n` |
| cs-ex-048/other-data | PASS | `8\n60\n` |
| cs-ex-049 | PASS | `True\n` |
| cs-ex-049/other-data | PASS | `False\n` |
| cs-ex-049/other-data-2 | PASS | `True\n` |
| cs-ex-049/other-data-3 | PASS | `False\n` |
| cs-ex-050 | PASS | `True\n` |
| cs-ex-050/other-data | PASS | `False\n` |
| cs-ex-050/other-data-2 | PASS | `False\n` |
| cs-ex-051 | PASS | `COLD\n` |
| cs-ex-051/other-data | PASS | `HOT\n` |
| cs-ex-051/other-data-2 | PASS | `MILD\n` |
| cs-ex-052 | PASS | `Screen SCR-07\n` |
| cs-ex-052/other-data | PASS | `Screen LOBBY-2\n` |
| cs-ex-053 | PASS | `[1987] Night Maps\n` |
| cs-ex-053/other-data | PASS | `[1987] River Lights\n` |
| cs-ex-053/other-data-2 | PASS | `[2004] Night Maps\n` |
| cs-ex-054 | PASS | `True\n` |
| cs-ex-054/other-data | PASS | `False\n` |
| cs-ex-054/other-data-2 | PASS | `True\n` |
| cs-ex-055 | PASS | `10\n22\n34\n46\n` |
| cs-ex-055/other-data | PASS | `3\n15\n27\n39\n` |
| cs-ex-056 | PASS | `15\n` |
| cs-ex-056/other-data | PASS | `36\n` |
| cs-ex-057 | PASS | `5\n` |
| cs-ex-057/other-data | PASS | `3\n` |
| cs-ex-057/other-data-2 | PASS | `0\n` |
| cs-ex-058 | PASS | `3\n10\n` |
| cs-ex-058/other-data | PASS | `4\n0\n` |
| cs-ex-058/other-data-2 | PASS | `0\n20\n` |
| cs-ex-059 | PASS | `3 of 5\n` |
| cs-ex-059/other-data | PASS | `1 of 4\n` |
| cs-ex-060 | PASS | `2\n4\n` |
| cs-ex-060/other-data | PASS | `1\n3\n` |
| cs-ex-061 | PASS | `8\n5\n` |
| cs-ex-061/other-data | PASS | `2\n5\n` |
| cs-ex-062 | PASS | `2700\n2700\n` |
| cs-ex-062/other-data | PASS | `3700\n2700\n` |
| cs-ex-063 | PASS | `cocoa\ntoast\nsoup\n` |
| cs-ex-063/other-data | PASS | `pie\nsoup\n` |
| cs-ex-064 | PASS | `9\n` |
| cs-ex-064/other-data | PASS | `NOT FOUND\n` |
| cs-ex-064/other-data-2 | PASS | `4\n` |
| cs-ex-065 | PASS | `East: 2\nPort: 1\n` |
| cs-ex-065/other-data | PASS | `Hill: 3\nPort: 1\n` |
| cs-ex-066 | PASS | `knee\n` |
| cs-ex-066/other-data | PASS | `knee\nelbow\n` |
| cs-ex-067 | PASS | `7\n` |
| cs-ex-067/other-data | PASS | `13\n` |
| cs-ex-068 | PASS | `True\n` |
| cs-ex-068/other-data | PASS | `False\n` |
| cs-ex-068/other-data-2 | PASS | `True\n` |
| cs-ex-069 | PASS | `N7: 12\n` |
| cs-ex-069/other-data | PASS | `N9: 32\n` |
| cs-ex-070 | PASS | `RADIO: HELP\nLAMP: HELP\n` |
| cs-ex-070/other-data | PASS | `RADIO: READY\nLAMP: READY\n` |
| cs-ex-071 | PASS | `65\n1\n` |
| cs-ex-071/other-data | PASS | `7\n2\n` |
| cs-ex-072 | PASS | `Atlas\nLights\nRiver\n` |
| cs-ex-072/other-data | PASS | `Bridge\nWinter\n` |
| cs-ex-073 | PASS | `3\n7\n` |
| cs-ex-073/other-data | PASS | `1\n10\n` |
| csc-ex-001 | PASS | `00000101\n` |
| csc-ex-001/other-data | PASS | `11001000\n` |
| csc-ex-002 | PASS | `2900000000\n966666666\n` |
| csc-ex-002/other-data | PASS | `4900000000\n1225000000\n` |
| csc-ex-003 | PASS | `Bucket: 7\nChecks: 2\n` |
| csc-ex-003/other-data | PASS | `Bucket: 7\nChecks: 3\n` |
| csc-ex-004 | PASS | `Longest: 1\n` |
| csc-ex-004/other-data | PASS | `Longest: 2\n` |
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
| int-ex-011 | PASS | `ok\ncheck\ncheck\n` |
| int-ex-011/other-data | PASS | `check\nok\ncheck\n` |
| int-ex-012 | PASS | `30\ngap\ngap\n5\n` |
| int-ex-012/other-data | PASS | `0\n-1\ngap\n` |
| int-ex-013 | PASS | `North: 11-22\nSouth: no phone\nHarbor: no phone\n` |
| int-ex-013/other-data | PASS | `North: no phone\nSouth: no phone\nHarbor: no phone\n` |
| int-ex-014 | PASS | `north N1\nmissing name\nmissing code\n` |
| int-ex-014/other-data | PASS | `missing code\nmissing name\nmissing code\n` |
| int-ex-015 | PASS | `A7: True\nB2: False\nC3: False\nD4: False\n` |
| int-ex-015/other-data | PASS | `A7: True\nB2: False\nC3: False\nD4: True\n` |
| int-ex-016 | PASS | `commands: send, list\nmira <- 2\nlisting\nerror\nerror\n` |
| int-ex-016/other-data | PASS | `commands: send, list\nmira <- 2\nlisting\nren <- 1\nerror\n` |
| int-ex-017 | PASS | `closed\nslow\nopen\nclosed\n` |
| int-ex-017/other-data | PASS | `closed\nopen\nslow\nclosed\n` |
| int-ex-018 | PASS | `40\n25\n50\n10\n` |
| int-ex-018/other-data | PASS | `40\n25\n50\n50\n` |
| int-ex-019 | PASS | `2\n` |
| int-ex-019/other-data | PASS | `3\n` |
| int-ex-020 | PASS | `Order { Item = lamp, Amount = 3 }\nbad amount 0\nbad amount 11\n` |
| int-ex-020/other-data | PASS | `Order { Item = lamp, Amount = 1 }\nOrder { Item = lamp, Amount = 10 }\nbad amount -5\n` |
| int-ex-021 | PASS | `ok ok ok\n7 7 7\nTrue True True\n` |
| int-ex-021/other-data | PASS | `ok\n7\nTrue\n` |
| int-ex-022 | PASS | `42\n-1\nren\n` |
| int-ex-022/other-data | PASS | `95\n95\nren\n` |
| int-ex-023 | PASS | `41\nA7\n` |
| int-ex-023/other-data | PASS | `41\nB2\n` |
| int-ex-024 | PASS | `30 40 50\none two\n` |
| int-ex-024/other-data | PASS | `40 50\none two\n` |
| int-ex-025 | PASS | `15\niona\n` |
| int-ex-025/other-data | PASS | `-2\niona\n` |
| int-ex-026 | PASS | `9 fire\n2 air\n2 door\n` |
| int-ex-026/other-data | PASS | `12 door\n9 fire\n2 air\n` |
| int-ex-027 | PASS | `65\n90\n` |
| int-ex-027/other-data | PASS | `45\n90\n` |
| int-ex-028 | PASS | `A7\n` |
| int-ex-028/other-data | PASS | `Z9\n` |
| int-ex-029 | PASS | `True\nFalse\n1\n` |
| int-ex-029/other-data | PASS | `False\nFalse\n2\n` |
| int-ex-030 | PASS | `True\nFalse\nid changed\nCrate { Id = 1, Weight = 25 }\n` |
| int-ex-030/other-data | PASS | `False\nFalse\nid changed\nCrate { Id = 1, Weight = 10 }\n` |
| int-ex-031 | PASS | `silent: 2\nstrangers: 1\n4 3\n` |
| int-ex-031/other-data | PASS | `silent: 4\nstrangers: 2\n4 2\n` |
| int-ex-032 | PASS | `allowed\npartial\ndenied\n` |
| int-ex-032/other-data | PASS | `denied\npartial\nallowed\n` |
| int-ex-033 | PASS | `2\n` |
| int-ex-033/other-data | PASS | `-1\n` |
| int-ex-034 | PASS | `5\n` |
| int-ex-034/other-data | PASS | `-1\n` |
| int-ex-035 | PASS | `10\n15\n35\n15\n18\n` |
| int-ex-035/other-data | PASS | `11\n10\n10\n10\n13\n` |
| int-ex-036 | PASS | `5\n12\nerror\nerror\n` |
| int-ex-036/other-data | PASS | `-5\n12\nerror\nerror\n` |
| int-ex-037 | PASS | `a7: 3\nb2: 1\n` |
| int-ex-037/other-data | PASS | `a7: 2\nB2: 2\n` |
| int-ex-038 | PASS | `1 2\n` |
| int-ex-038/other-data | PASS | `none\n` |
| int-ex-039 | PASS | `iona: 1\nmira: 1\nren: 3\n` |
| int-ex-039/other-data | PASS | `kai: 1\nmira: 1\nren: 2\nsam: 1\n` |
| int-ex-040 | PASS | `already waiting\nserved mira\n2\nserved ren\nserved mira\nnobody\n` |
| int-ex-040/other-data | PASS | `1\nserved mira\nnobody\n1\nserved mira\nnobody\nnobody\n` |
| int-ex-041 | PASS | `signal 1\nsignal 2\nsignal 3\n6\n` |
| int-ex-041/other-data | PASS | `signal 1\nsignal 2\nsignal 3\nsignal 4\n10\n` |
| int-ex-042 | PASS | `10\ninf\n11\n?\n3\n` |
| int-ex-042/other-data | PASS | `3\ninf\n11\n?\n3\n` |
| int-ex-043 | PASS | `160\n100\n80\n` |
| int-ex-043/other-data | PASS | `180\n100\n90\n` |
| int-ex-044 | PASS | `A7: True True\nB2: False True\nC3: False True\n` |
| int-ex-044/other-data | PASS | `A7: False True\nB2: False True\nC3: False True\n` |
| int-ex-045 | PASS | `0: north\n1: south\n2: harbor\n` |
| int-ex-045/other-data | PASS | `0: tower\n1: depot\n` |
| int-ex-046 | PASS | `ping\npong\nping\nlimit reached\nlimit reached\n` |
| int-ex-046/other-data | PASS | `ping\npong\nlimit reached\nlimit reached\nlimit reached\n` |
| int-ex-047 | PASS | `low: 15\nlow: 10\n` |
| int-ex-047/other-data | PASS | `low: 15\nlow: 0\nlow: -5\n` |
| int-ex-048 | PASS | `ALARM\nnormal\nALARM\n` |
| int-ex-048/other-data | PASS | `ALARM\n` |
| int-ex-049 | PASS | `first\nthird\n` |
| int-ex-049/other-data | PASS | `first\nagain\n` |
| int-ex-050 | PASS | `first 5\nall 5\nall 8\n` |
| int-ex-050/other-data | PASS | `first 3\nall 3\nall 3\nall 4\n` |
| int-ex-051 | PASS | `door lamp open pump\n` |
| int-ex-051/other-data | PASS | `door lost open pump signal\n` |
| int-ex-052 | PASS | `maps: Kai\nradio: Mira\nradio: Ren\nrepair: Ren\n` |
| int-ex-052/other-data | PASS | `radio: Mira\nrepair: Ren\n` |
| int-ex-053 | PASS | `high cable\nhigh fire\nmedium air\nlow door\n` |
| int-ex-053/other-data | PASS | `high cable\nhigh door\nhigh fire\nmedium air\n` |
| int-ex-054 | PASS | `1/3: iona kai\n3/3: sam\n9/3:\n` |
| int-ex-054/other-data | PASS | `1/2: iona kai mira ren\n3/2:\n9/2:\n` |
| int-ex-055 | PASS | `South pump x3\nNorth door x2\n` |
| int-ex-055/other-data | PASS | `South pump x3\n` |
| int-ex-056 | PASS | `28\n` |
| int-ex-056/other-data | PASS | `0\n` |
| int-ex-057 | PASS | `B2 -> Harbor\nA7 -> Tower\nB2 -> Depot\n` |
| int-ex-057/other-data | PASS | `B2 -> Harbor\nA7 -> Tower\nA7 -> Garden\nB2 -> Depot\n` |
| int-ex-058 | PASS | `Harbor: 45\nNorth: 15\nGarden: 0\nSouth: 0\n` |
| int-ex-058/other-data | PASS | `South: 90\nHarbor: 45\nGarden: 0\nNorth: 0\n` |
| int-ex-059 | PASS | `reading S1\nreading S2\nmax 100\nmin 98\n` |
| int-ex-059/other-data | PASS | `reading S5\nmax 106\nmin 106\n` |
| int-ex-060 | PASS | `read ' ok '\n> ok\nread ''\nread 'low'\n> low\nread 'stop'\n` |
| int-ex-060/other-data | PASS | `read ' ok '\n> ok\nread ''\nread 'stop'\n` |
| int-ex-061 | PASS | `gate is closed\nFormatException\n` |
| int-ex-061/other-data | PASS | `gate is closed\nDivideByZeroException\n` |
| int-ex-062 | PASS | `level 2\nbad digit\nalone\n` |
| int-ex-062/other-data | PASS | `bad digit\nbad digit\nalone\n` |
| int-ex-063 | PASS | `retry\nnot found\nstop: code 403\n` |
| int-ex-063/other-data | PASS | `not found\nretry\nstop: code 499\n` |
| int-ex-064 | PASS | `retry 1\nretry 2\ndata\nretry 1\nretry 2\nfailed: timeout\nfailed: wrong password\n` |
| int-ex-064/other-data | PASS | `retry 1\nfailed: timeout\nretry 1\nfailed: timeout\nfailed: wrong password\n` |
| int-ex-065 | PASS | `0\n1\n2\n` |
| int-ex-065/other-data | PASS | `3\n4\n5\n` |
| int-ex-066 | PASS | `lamp closed\nerror: radio is stuck\npower closed\n` |
| int-ex-066/other-data | PASS | `error: lamp is stuck\nradio closed\npower closed\n` |
| int-ex-067 | PASS | `open\ntook 2\nclose\nopen\nclose\nno cocoa\n` |
| int-ex-067/other-data | PASS | `open\nclose\nno cocoa\nopen\ntook 7\nclose\n` |
| int-ex-068 | PASS | `night\nalarm\nnight\nday\n` |
| int-ex-068/other-data | PASS | `night\nalarm\nnight\nrepair\n` |
| int-ex-069 | PASS | `accepted\nshort name; bad floor; bad mail\nbad floor\n` |
| int-ex-069/other-data | PASS | `short name; bad mail\nshort name; bad floor; bad mail\nbad floor\n` |
| int-ex-070 | PASS | `checking 40\npower 40\nerror: not a number\nchecking 250\nerror: too much\n` |
| int-ex-070/other-data | PASS | `checking 40\npower 40\nerror: not a number\nchecking 250\npower 250\n` |
| int-ex-071 | PASS | `45\n` |
| int-ex-071/other-data | PASS | `0\n` |
| int-ex-072 | PASS | `False\nTrue\n5\n` |
| int-ex-072/other-data | PASS | `False\nTrue\n41\n` |
| int-ex-073 | PASS | `ask north\nask south\nsouth: 7\nnorth: 3\ntotal 10\n` |
| int-ex-073/other-data | PASS | `ask north\nask south\nsouth: 20\nnorth: 3\ntotal 23\n` |
| int-ex-074 | PASS | `load north\nload south\n40 40 40\n` |
| int-ex-074/other-data | PASS | `load north\n40 40 40\n` |
| int-ex-075 | PASS | `1749\nharbor\n` |
| int-ex-075/other-data | PASS | `836\nlake\n` |
| int-ex-076 | PASS | `all clear\nno answer\n` |
| int-ex-076/other-data | PASS | `storm\nno answer\n` |
| int-ex-077 | PASS | `part 1\npart 2\ncancelled\n` |
| int-ex-077/other-data | PASS | `part 1\npart 2\npart 3\npart 4\npart 5\ndone\n` |
| int-ex-078 | PASS | `3 False\n5 True\n` |
| int-ex-078/other-data | PASS | `1 False\n5 True\n` |
| int-ex-079 | PASS | `saved\nfailed: empty name\n` |
| int-ex-079/other-data | PASS | `failed: empty name\nsaved\nsaved\n` |
| int-ex-080 | PASS | `ok: 2\nno link: south\nno link: tower\n` |
| int-ex-080/other-data | PASS | `ok: 1\nno link: north\nno link: south\nno link: tower\n` |
| int-ex-081 | PASS | `PASS Cool_StopsAtZero 0\nPASS Cool_Subtracts 7\n` |
| int-ex-081/other-data | PASS | `PASS Cool_StopsAtZero 0\nPASS Cool_Subtracts 27\n` |
| int-ex-082 | PASS | `PASS\nFAIL: no exception\nFAIL: InvalidOperationException\n` |
| int-ex-082/other-data | PASS | `FAIL: no exception\nFAIL: no exception\nFAIL: InvalidOperationException\n` |
| int-ex-083 | PASS | `4/4\n` |
| int-ex-083/other-data | PASS | `FAIL wrong row: 20\n3/4\n` |
| int-ex-084 | PASS | `Good: 3/3\nBroken: 2/3\n` |
| int-ex-084/other-data | PASS | `Good: 3/3\nBroken: 1/3\n` |
| int-ex-085 | PASS | `2\n0\n1\n0\n` |
| int-ex-085/other-data | PASS | `2\n0\n1\n1\n` |
| int-ex-086 | PASS | `-\n-\nab\nabc\nabc\n` |
| int-ex-086/other-data | PASS | `-\n-\nab\nabc\nsta\n` |
| int-ex-087 | PASS | `1/5: False\n1/6: True\n1/9: False\n2/7: True\n` |
| int-ex-087/other-data | PASS | `1/5: False\n1/4: False\n1/9: True\n2/7: True\n` |
| int-ex-088 | PASS | `True after 1\nTrue after 3\nFalse after 3\n` |
| int-ex-088/other-data | PASS | `True after 1\nTrue after 2\nFalse after 3\n` |
| int-ex-089 | PASS | `north 210\nsouth 310\nharbor 410\n` |
| int-ex-089/other-data | PASS | `north 260\nsouth 380\nharbor 500\n` |
| int-ex-090 | PASS | `no link\ncharge\ntoo heavy\ngo\n` |
| int-ex-090/other-data | PASS | `no link\ncharge\ntoo heavy\nno link\n` |
| int-ex-091 | PASS | `north 30\nsouth 45\nleader: south\n` |
| int-ex-091/other-data | PASS | `north 110\nsouth 45\nleader: north\n` |
| int-ex-092 | PASS | `lamp=5, pump=30\n2 items, 35\n` |
| int-ex-092/other-data | PASS | `door=7, lamp=5, pump=30\n3 items, 42\n` |
| int-ex-093 | PASS | `1. running low\n2. not enough\nmessages: 2\n` |
| int-ex-093/other-data | PASS | `messages: 0\n` |
| int-ex-094 | PASS | `blue\nru\nnot set\n` |
| int-ex-094/other-data | PASS | `green\nru\nnot set\n` |
| int-ex-095 | PASS | `30\n25\n60\n` |
| int-ex-095/other-data | PASS | `12\n25\n24\n` |
| int-ex-096 | PASS | `loading a\na: A\nloading b\nb: B\na: A\nloading none\nnone: empty\nnone: empty\na: A\n` |
| int-ex-096/other-data | PASS | `loading a\na: A\nloading b\nb: B\na: A\nloading none\nnone: empty\nnone: empty\nloading c\nc: C\n` |
| int-ex-097 | PASS | `first: ready\nsecond: ready\nfirst: ready\nsecond: no cocoa\n` |
| int-ex-097/other-data | PASS | `first: ready\nsecond: no cocoa\nfirst: no cocoa\nsecond: no cocoa\n` |
| int-ex-098 | PASS | `configured\nsettings created\nFalse\nTrue\nNorth\n` |
| int-ex-098/other-data | PASS | `configured\nsettings created\nFalse\nTrue\nHarbor\n` |
| int-ex-099 | PASS | `North: 50\nSouth: silent\nHarbor: 60\n` |
| int-ex-099/other-data | PASS | `North: 50\nSouth: 50\nHarbor: silent\n` |
| int-ex-100 | PASS | `North 40\nTower 0\n! South: silent\n! Harbor: bad value\n! North: duplicate\n` |
| int-ex-100/other-data | PASS | `North 40\n! South: silent\n! Harbor: bad value\n! North: duplicate\n! South: duplicate\n` |
| int-ex-101 | PASS | `low: North\naverage: 47\nsilent: South\naverage: unknown\nsilent: Island\n` |
| int-ex-101/other-data | PASS | `average: 70\nsilent: South\naverage: unknown\nsilent: Island\n` |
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
| jun-ex-042 | PASS | `tea        50\ncocoa      90\nsoup      150\n` |
| jun-ex-042/other-data | PASS | `tea         5\ncocoa      90\nsoup     1500\n` |
| jun-ex-043 | PASS | `66.7\n` |
| jun-ex-043/other-data | PASS | `100.0\n` |
| jun-ex-043/other-data-2 | PASS | `25.0\n` |
| jun-ex-044 | PASS | `REN\nFREE\nSAM\n` |
| jun-ex-044/other-data | PASS | `FREE\nIONA\n` |
| jun-ex-045 | PASS | `GO\nSLOW\nSTOP\n` |
| jun-ex-045/other-data | PASS | `STOP\nSLOW\nSTOP\n` |
| jun-ex-046 | PASS | `Aster. Night Maps, 1987\n` |
| jun-ex-046/other-data | PASS | `Orlen. River Lights, 2004\n` |
| jun-ex-047 | PASS | `#####\n#...#\n#####\n` |
| jun-ex-047/other-data | PASS | `#####\n#...#\n#...#\n#####\n` |
| jun-ex-047/other-data-2 | PASS | `###\n#.#\n###\n` |
| jun-ex-048 | PASS | `3\n` |
| jun-ex-048/other-data | PASS | `0\n` |
| jun-ex-048/other-data-2 | PASS | `1\n` |
| jun-ex-049 | PASS | `0 2\n2 0\n` |
| jun-ex-049/other-data | PASS | `0 2\n1 0\n1 1\n2 0\n` |
| jun-ex-050 | PASS | `1\n3\n7\n` |
| jun-ex-050/other-data | PASS | `1\n4\n7\n` |
| jun-ex-051 | PASS | `tunnel\nbridge\nstation\n` |
| jun-ex-051/other-data | PASS | `yard\ngate\n` |
| jun-ex-052 | PASS | `lamp\nbooks\n1\n` |
| jun-ex-052/other-data | PASS | `lamp\n2\n` |
| jun-ex-052/other-data-2 | PASS | `lamp\nbooks\njam\n0\n` |
| jun-ex-053 | PASS | `SAVED 40\nBAD RESERVE\nSAVED 0\n` |
| jun-ex-053/other-data | PASS | `BAD RESERVE\nSAVED 15\n` |
| jun-ex-054 | PASS | `pump: 3\nlamp: 2\ngate: 1\n` |
| jun-ex-054/other-data | PASS | `lamp: 2\ndoor: 1\ngate: 1\n` |
| jun-ex-055 | PASS | `Bakery\nHill\n` |
| jun-ex-055/other-data | PASS | `Port\nBakery\n` |
| jun-ex-056 | PASS | `08.01.2027\n` |
| jun-ex-056/other-data | PASS | `05.03.2028\n` |
| jun-ex-057 | PASS | `165\n` |
| jun-ex-057/other-data | PASS | `240\n` |
| jun-ex-058 | PASS | `LATE 8\nOK 8\nBAD\n` |
| jun-ex-058/other-data | PASS | `OK 0\nBAD\nLATE 1\n` |

Итог: **446/446**.

Повторить: `npm run content:verify-dotnet`.