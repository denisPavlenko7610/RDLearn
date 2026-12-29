# CF-202 — .NET эталонные решения

Проверено: 2026-12-29T15:12:11.974Z. Цель: .NET 10, отдельная консольная программа и процесс для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.

| ID | Результат | Ожидаемый stdout |
|---|---|---|
| adv-ex-001 | PASS | `2\n` |
| adv-ex-001/other-data | PASS | `1\n` |
| adv-ex-002 | PASS | `2\n` |
| adv-ex-002/other-data | PASS | `3\n` |
| adv-ex-003 | PASS | `фильтр,насос\n` |
| adv-ex-003/other-data | PASS | `кабель\n` |
| adv-ex-004 | PASS | `1 2 фильтр,насос\n` |
| adv-ex-004/other-data | PASS | `1 2 фильтр,клапан\n` |
| adv-ex-005 | PASS | `2,3 -> 3,3\n` |
| adv-ex-005/other-data | PASS | `-1,0 -> 0,0\n` |
| adv-ex-006 | PASS | `3 4\n` |
| adv-ex-006/other-data | PASS | `5 6\n` |
| adv-ex-007 | PASS | `12\n` |
| adv-ex-007/other-data | PASS | `8\n` |
| adv-ex-008 | PASS | `40,15,70\n` |
| adv-ex-008/other-data | PASS | `11,9\n` |
| adv-ex-009 | PASS | `True\n` |
| adv-ex-009/other-data | PASS | `False\n` |
| adv-ex-010 | PASS | `ошибка: min\n` |
| adv-ex-010/other-data | PASS | `1..5\n` |
| adv-ex-011 | PASS | `4\n` |
| adv-ex-011/other-data | PASS | `7\n` |
| adv-ex-012 | PASS | `не найден\n` |
| adv-ex-012/other-data | PASS | `уровень 4\n` |
| adv-ex-013 | PASS | `3 4\n` |
| adv-ex-013/other-data | PASS | `8 9\n` |
| adv-ex-014 | PASS | `0 1 2 ` |
| adv-ex-014/other-data | PASS | `0 1 2 3 ` |
| adv-ex-015 | PASS | `0;1;2;\n` |
| adv-ex-015/other-data | PASS | `0;1;2;3;4;\n` |
| adv-ex-016 | PASS | `3 5 6 ` |
| adv-ex-016/other-data | PASS | `18 1 ` |
| adv-ex-017 | PASS | `9\n` |
| adv-ex-017/other-data | PASS | `30\n` |
| adv-ex-018 | PASS | `4 14\n` |
| adv-ex-018/other-data | PASS | `7 17\n` |
| adv-ex-019 | PASS | `99,0,12,42\n` |
| adv-ex-019/other-range | PASS | `5,6,0,8,9\n` |
| adv-ex-020 | PASS | `19\n` |
| adv-ex-020/empty-at-end | PASS | `0\n` |
| adv-ex-020/one-reading | PASS | `99\n` |
| adv-ex-021 | PASS | `1,4,6,4\n` |
| adv-ex-021/other-data | PASS | `2,4,6,4\n` |
| adv-ex-022 | PASS | `1,2 9\n` |
| adv-ex-022/other-data | PASS | `1,2 0\n` |
| adv-ex-023 | PASS | `3\n` |
| adv-ex-023/other-data | PASS | `6\n` |
| adv-ex-024 | PASS | `сбой\n0\n` |
| adv-ex-024/other-data | PASS | `готово\n0\n` |
| adv-ex-025 | PASS | `есть\nнет\n` |
| adv-ex-025/other-data | PASS | `есть\nесть\nнет\n` |
| adv-ex-026 | PASS | `False 4\n` |
| adv-ex-026/other-data | PASS | `True 2\n` |
| adv-ex-027 | PASS | `тревога\nпроверка\nотчёт\n` |
| adv-ex-027/other-data | PASS | `проверка\nотчёт\nтревога\n` |
| adv-ex-028 | PASS | `насос\nклапан\nдатчик\n` |
| adv-ex-028/other-data | PASS | `B\nA\nC\n` |
| adv-ex-029 | PASS | `1 4\n` |
| adv-ex-029/other-data | PASS | `1 6\n` |
| adv-ex-030 | PASS | `1,4,9\n` |
| adv-ex-030/other-data | PASS | `1,4,9,16\n` |
| adv-ex-031 | PASS | `10 99\n` |
| adv-ex-031/other-data | PASS | `10 50\n` |
| adv-ex-032 | PASS | `7\n` |
| adv-ex-032/other-data | PASS | `-1\n` |
| adv-ex-033 | PASS | `1,4,9\n` |
| adv-ex-033/other-data | PASS | `1,4,9,16,25\n` |
| adv-ex-034 | PASS | `6 3\n` |
| adv-ex-034/other-data | PASS | `10 5\n` |
| adv-ex-035 | PASS | `Мира Кай Рен ` |
| adv-ex-035/other-data | PASS | `Рен Мира Кай ` |
| adv-ex-036 | PASS | `-1,0,2147483647\n` |
| adv-ex-036/other-data | PASS | `-1,0,100\n` |
| adv-ex-037 | PASS | `4 10 4\n` |
| adv-ex-037/other-data | PASS | `6 21 6\n` |
| adv-ex-038 | PASS | `5,7\n` |
| adv-ex-038/other-data | PASS | `3,8\n` |
| adv-ex-039 | PASS | `A 5\nB 1\n` |
| adv-ex-039/other-data | PASS | `A 1\nC 5\n` |
| adv-ex-040 | PASS | `2,5,5,9\n` |
| adv-ex-040/other-data | PASS | `7,7,8\n` |
| adv-ex-041 | PASS | `температура\nнеизвестный\nдавление\n` |
| adv-ex-041/other-data | PASS | `неизвестный\nдавление\n` |
| adv-ex-042 | PASS | `1 12\n2 0\n` |
| adv-ex-042/other-data | PASS | `1 0\n2 3\n` |
| adv-ex-043 | PASS | `Кай:фильтр,Рен:насос,Рен:кабель\n` |
| adv-ex-043/other-data | PASS | `Кай:фильтр,Рен:клапан,Рен:кабель\n` |
| adv-ex-044 | PASS | `1,2,3\n` |
| adv-ex-044/other-data | PASS | `7,8,9\n` |
| adv-ex-045 | PASS | `0\n` |
| adv-ex-045/other-data | PASS | `9\n` |
| adv-ex-046 | PASS | `3 18\n` |
| adv-ex-046/other-data | PASS | `2 2\n` |
| adv-ex-047 | PASS | `4,6,8\n` |
| adv-ex-047/other-data | PASS | `6,8\n` |
| adv-ex-048 | PASS | `4,6,8\n` |
| adv-ex-048/other-data | PASS | `3,4,5,6,7,8\n` |
| adv-ex-049 | PASS | `сбой насоса\n` |
| adv-ex-049/other-data | PASS | `всё в порядке\n` |
| adv-ex-050 | PASS | `насос\nклапан\n` |
| adv-ex-050/other-data | PASS | `насос\nдатчик\n` |
| adv-ex-051 | PASS | `3\n` |
| adv-ex-051/other-data | PASS | `5\n` |
| adv-ex-052 | PASS | `отмена\n` |
| adv-ex-052/other-data | PASS | `работаю\n` |
| adv-ex-053 | PASS | `1,2\n` |
| adv-ex-053/other-data | PASS | `5,9\n` |
| adv-ex-054 | PASS | `40\n` |
| adv-ex-054/other-data | PASS | `15\n` |
| adv-ex-055 | PASS | `дальний\n` |
| adv-ex-055/other-data | PASS | `ближний\n` |
| adv-ex-056 | PASS | `резерв\n` |
| adv-ex-056/other-data | PASS | `нет ответа\n` |
| adv-ex-057 | PASS | `6\n` |
| adv-ex-057/other-data | PASS | `21\n` |
| adv-ex-058 | PASS | `3\n` |
| adv-ex-058/other-data | PASS | `5\n` |
| adv-ex-059 | PASS | `таймаут\n` |
| adv-ex-059/other-data | PASS | `ответ\n` |
| adv-ex-060 | PASS | `таймаут\n` |
| adv-ex-060/other-data | PASS | `отменено\n` |
| adv-ex-061 | PASS | `2\n` |
| adv-ex-061/other-data | PASS | `12\n` |
| adv-ex-062 | PASS | `8\n` |
| adv-ex-062/other-data | PASS | `14\n` |
| adv-ex-063 | PASS | `6 4 10\n` |
| adv-ex-063/other-data | PASS | `1 9 10\n` |
| adv-ex-064 | PASS | `не хватает\n10\n` |
| adv-ex-064/other-data | PASS | `выдано\n4\n` |
| adv-ex-065 | PASS | `5\n` |
| adv-ex-065/other-data | PASS | `12\n` |
| adv-ex-066 | PASS | `9\n` |
| adv-ex-066/other-data | PASS | `12\n` |
| adv-ex-067 | PASS | `2\n` |
| adv-ex-067/other-data | PASS | `4\n` |
| adv-ex-068 | PASS | `сбой\n1\n` |
| adv-ex-068/other-data | PASS | `готово\n1\n` |
| adv-ex-069 | PASS | `2\n` |
| adv-ex-069/other-data | PASS | `1\n` |
| adv-ex-070 | PASS | `70 70 1\n` |
| adv-ex-070/other-data | PASS | `20 20 1\n` |
| adv-ex-071 | PASS | `6\n` |
| adv-ex-071/other-data | PASS | `15\n` |
| adv-ex-072 | PASS | `2\n` |
| adv-ex-072/other-data | PASS | `1\n` |
| adv-ex-073 | PASS | `1 2\n` |
| adv-ex-073/other-data | PASS | `1 4\n` |
| adv-ex-074 | PASS | `открыт\n` |
| adv-ex-074/other-data | PASS | `закрыт\n` |
| adv-ex-075 | PASS | `тревога\n` |
| adv-ex-075/other-data | PASS | `отчёт\n` |
| adv-ex-076 | PASS | `буфер\nсеть\n` |
| adv-ex-076/other-data | PASS | `буфер\nфайл\n` |
| adv-ex-077 | PASS | `3\n` |
| adv-ex-077/other-data | PASS | `4\n` |
| adv-ex-078 | PASS | `5 3\n` |
| adv-ex-078/other-data | PASS | `0 0\n` |
| adv-ex-079 | PASS | `{"Level":3,"Name":"base"}\nTrue\n` |
| adv-ex-079/other-data | PASS | `{"Level":0,"Name":"base"}\nTrue\n` |
| adv-ex-080 | PASS | `"3;4" Point { X = 3, Y = 4 }\n` |
| adv-ex-080/other-data | PASS | `"-1;7" Point { X = -1, Y = 7 }\n` |
| adv-ex-081 | PASS | `2 21 C\n` |
| adv-ex-081/other-data | PASS | `2 -5 C\n` |
| adv-ex-082 | PASS | `версия 7\n` |
| adv-ex-082/other-data | PASS | `прочитано\n` |
| adv-ex-083 | PASS | `отклонено\n` |
| adv-ex-083/other-data | PASS | `уровень 3\n` |
| adv-ex-084 | PASS | `повреждено\n` |
| adv-ex-084/other-data | PASS | `2\n` |
| adv-ex-085 | PASS | `0\n` |
| adv-ex-085/other-data | PASS | `1\n` |
| adv-ex-086 | PASS | `42 True\n` |
| adv-ex-086/other-data | PASS | `7 True\n` |
| adv-ex-087 | PASS | `в срок\n` |
| adv-ex-087/other-data | PASS | `просрочено\n` |
| adv-ex-088 | PASS | `1\n` |
| adv-ex-088/other-data | PASS | `0\n` |
| adv-ex-089 | PASS | `3 0\n` |
| adv-ex-089/other-data | PASS | `6 0\n` |
| adv-ex-090 | PASS | `нет\n` |
| adv-ex-090/other-data | PASS | `1\n` |
| adv-ex-091 | PASS | `True\n` |
| adv-ex-091/other-data | PASS | `False\n` |
| adv-ex-092 | PASS | `False\n` |
| adv-ex-092/other-data | PASS | `True\n` |
| adv-ex-093 | PASS | `event=login user=mira\n` |
| adv-ex-093/other-data | PASS | `event=login user=ren\n` |
| adv-ex-094 | PASS | `user=mira\ntoken=***\nsize=6\n` |
| adv-ex-094/other-data | PASS | `user=mira\ntoken=***\nsize=3\n` |
| adv-ex-095 | PASS | `True 5050\n` |
| adv-ex-095/other-data | PASS | `True 500500\n` |
| adv-ex-096 | PASS | `701 True\n` |
| adv-ex-096/other-data | PASS | `6 True\n` |
| adv-ex-097 | PASS | `Name=Кай\nLevel=3\n` |
| adv-ex-097/other-data | PASS | `Name=Кай\nLevel=8\n` |
| adv-ex-098 | PASS | `нет\n` |
| adv-ex-098/other-data | PASS | `4\n` |
| adv-ex-099 | PASS | `start,stop\n` |
| adv-ex-099/other-data | PASS | `halt,start\n` |
| adv-ex-100 | PASS | `нет\n` |
| adv-ex-100/other-data | PASS | `есть\n` |
| adv-ex-101 | PASS | `True\n` |
| adv-ex-101/other-data | PASS | `False\n` |
| adv-ex-102 | PASS | `норма\n` |
| adv-ex-102/other-data | PASS | `тревога\n` |
| adv-ex-103 | PASS | `N-1 5 C\n` |
| adv-ex-103/other-data | PASS | `N-1 9 C\n` |
| adv-ex-104 | PASS | `нет поля: Unit\n` |
| adv-ex-104/other-data | PASS | `нет поля: Value\n` |
| adv-ex-105 | PASS | `2\n` |
| adv-ex-105/other-data | PASS | `1\n2\n` |
| adv-ex-106 | PASS | `1\n` |
| adv-ex-106/other-data | PASS | `0\n` |
| adv-ex-107 | PASS | `pong\n` |
| adv-ex-107/other-data | PASS | `нет команды\n` |
| adv-ex-108 | PASS | `pong\nполдень\n` |
| adv-ex-108/other-data | PASS | `полдень\nнет команды\n` |
| adv-ex-109 | PASS | `итого 5\n` |
| adv-ex-109/other-data | PASS | `итого 11\n` |
| adv-ex-110 | PASS | `8\n` |
| adv-ex-110/other-data | PASS | `7\n` |
| adv-ex-111 | PASS | `3\n` |
| adv-ex-111/other-data | PASS | `5\n` |
| adv-ex-112 | PASS | `отчёт: mira\nотчёт: ren\n` |
| adv-ex-112/other-data | PASS | `отчёт: mira\nотчёт: kai\n` |
| adv-ex-113 | PASS | `1 3\n` |
| adv-ex-113/other-data | PASS | `1 1\n` |
| adv-ex-114 | PASS | `не сохранено\n` |
| adv-ex-114/other-data | PASS | `отправлено\n` |
| adv-ex-115 | PASS | `80\n` |
| adv-ex-115/other-data | PASS | `90\n` |
| adv-ex-116 | PASS | `70\n70\n` |
| adv-ex-116/other-data | PASS | `95\n95\n` |
| adv-ex-117 | PASS | `всего 12\n` |
| adv-ex-117/other-data | PASS | `всего 11\n` |
| adv-ex-118 | PASS | `True 3\n` |
| adv-ex-118/other-data | PASS | `True 5\n` |
| adv-ex-119 | PASS | `pump=8\nvalve=7\n` |
| adv-ex-119/other-data | PASS | `a=2\nb=1\n` |
| adv-ex-120 | PASS | `{"pump":5,"valve":7}\nTrue\n` |
| adv-ex-120/other-data | PASS | `{"pump":8,"valve":7}\nTrue\n` |
| alg-ex-001 | PASS | `1: 4 -> 4\n2: 7 -> 11\n3: 2 -> 13\n` |
| alg-ex-001/other-data | PASS | `1: 10 -> 10\n2: -3 -> 7\n` |
| alg-ex-001/other-data-2 | PASS | `1: 5 -> 5\n` |
| alg-ex-002 | PASS | `9\n` |
| alg-ex-002/other-data | PASS | `99\n` |
| alg-ex-002/other-data-2 | PASS | `7\n` |
| alg-ex-003 | PASS | `5 6\n` |
| alg-ex-003/other-data | PASS | `7 28\n` |
| alg-ex-003/other-data-2 | PASS | `0 1\n` |
| alg-ex-004 | PASS | `повтор 9, проверок 4\n` |
| alg-ex-004/other-data | PASS | `повтор 1, проверок 3\n` |
| alg-ex-004/other-data-2 | PASS | `повтор -1, проверок 3\n` |
| alg-ex-005 | PASS | `10\n` |
| alg-ex-005/other-data | PASS | `3\n` |
| alg-ex-005/other-data-2 | PASS | `0\n` |
| alg-ex-006 | PASS | `1594323\nвызовов: 5\n` |
| alg-ex-006/other-data | PASS | `4611686018427387904\nвызовов: 7\n` |
| alg-ex-006/other-data-2 | PASS | `1\nвызовов: 1\n` |
| alg-ex-007 | PASS | `5 3 8 0 0 0\n` |
| alg-ex-007/other-data | PASS | `0 0\n` |
| alg-ex-007/other-data-2 | PASS | `7 7 0\n` |
| alg-ex-008 | PASS | `1 5 4 3 2 6\n` |
| alg-ex-008/other-data | PASS | `6 5 4 3 2 1\n` |
| alg-ex-008/other-data-2 | PASS | `1 2 3 4 5 6\n` |
| alg-ex-009 | PASS | `90 70\n` |
| alg-ex-009/other-data | PASS | `30 20\n` |
| alg-ex-009/other-data-2 | PASS | `5 1\n` |
| alg-ex-010 | PASS | `-5, показание 2\n` |
| alg-ex-010/other-data | PASS | `нет данных\n` |
| alg-ex-010/other-data-2 | PASS | `7, показание 1\n` |
| alg-ex-011 | PASS | `5 8 99 12 16\n` |
| alg-ex-011/other-data | PASS | `99 5 8 12 16\n` |
| alg-ex-011/other-data-2 | PASS | `5 8 12 16 99\n` |
| alg-ex-012 | PASS | `2: 3 9\n` |
| alg-ex-012/other-data | PASS | `0: \n` |
| alg-ex-012/other-data-2 | PASS | `2: 1 2\n` |
| alg-ex-013 | PASS | `17\n10\n7\n` |
| alg-ex-013/other-data | PASS | `-5\n-4\n-7\n` |
| alg-ex-013/other-data-2 | PASS | `4000000001\n2000000000\n0\n` |
| alg-ex-014 | PASS | `отрезков 3, шагов 4\n` |
| alg-ex-014/other-data | PASS | `отрезков 3, шагов 3\n` |
| alg-ex-014/other-data-2 | PASS | `отрезков 0, шагов 2\n` |
| alg-ex-015 | PASS | `нет\n` |
| alg-ex-015/other-data | PASS | `да\n` |
| alg-ex-015/other-data-2 | PASS | `да\n` |
| alg-ex-015/other-data-3 | PASS | `да\n` |
| alg-ex-016 | PASS | `e\n` |
| alg-ex-016/other-data | PASS | `-\n` |
| alg-ex-016/other-data-2 | PASS | `x\n` |
| alg-ex-017 | PASS | `3 6\n2 5\n1 4\n` |
| alg-ex-017/other-data | PASS | `7 8 9\n` |
| alg-ex-017/other-data-2 | PASS | `2 4\n1 3\n` |
| alg-ex-018 | PASS | `20\n` |
| alg-ex-018/other-data | PASS | `6\n` |
| alg-ex-018/other-data-2 | PASS | `14\n` |
| alg-ex-019 | PASS | `4 4 4 8 8\n` |
| alg-ex-019/other-data | PASS | `3 3 3 0 0\n` |
| alg-ex-019/other-data-2 | PASS | `4 4 104 1 1\n` |
| alg-ex-020 | PASS | `3 гостей в 12\n` |
| alg-ex-020/other-data | PASS | `2 гостей в 12\n` |
| alg-ex-020/other-data-2 | PASS | `3 гостей в 12\n` |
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
| dp-ex-001 | PASS | `топливо 110, вода 50, всего 160\n` |
| dp-ex-001/other-data | PASS | `топливо 80, вода 50, всего 130\n` |
| dp-ex-001/other-data-2 | PASS | `топливо 110, вода 490, всего 600\n` |
| dp-ex-002 | PASS | `строк: 3\nмасло: 40 \| фильтр: 15 \| итого: 55\n` |
| dp-ex-002/other-data | PASS | `строк: 3\nвода: 5 \| фильтр: 15 \| итого: 20\n` |
| dp-ex-002/other-data-2 | PASS | `строк: 3\nсвет: 0 \| фильтр: 15 \| итого: 15\n` |
| dp-ex-003 | PASS | `среднее: 0\n` |
| dp-ex-003/other-data | PASS | `среднее: 7\n` |
| dp-ex-003/other-data-2 | PASS | `среднее: 9\n` |
| dp-ex-004 | PASS | `сумма: 12\nsum;12\n` |
| dp-ex-004/other-data | PASS | `сумма: 0\nsum;0\n` |
| dp-ex-004/other-data-2 | PASS | `сумма: 6\nsum;6\n` |
| dp-ex-005 | PASS | `150\n` |
| dp-ex-005/other-data | PASS | `140\n` |
| dp-ex-005/other-data-2 | PASS | `200\n` |
| dp-ex-006 | PASS | `250\n` |
| dp-ex-006/other-data | PASS | `0\n` |
| dp-ex-006/other-data-2 | PASS | `100\n` |
| dp-ex-007 | PASS | `50\n16\n` |
| dp-ex-007/other-data | PASS | `50\n49\n` |
| dp-ex-007/other-data-2 | PASS | `50\n0\n` |
| dp-ex-008 | PASS | `0: договор соблюдён\n0: договор соблюдён\n` |
| dp-ex-008/other-data | PASS | `30: договор соблюдён\n9: договор соблюдён\n` |
| dp-ex-008/other-data-2 | PASS | `1: договор соблюдён\n0: договор соблюдён\n` |
| dp-ex-009 | PASS | `печать: отчёт\nпечать: отчёт\nскан\n` |
| dp-ex-009/other-data | PASS | `печать: схема\nпечать: схема\nскан\n` |
| dp-ex-009/other-data-2 | PASS | `печать: отчёт\nпечать: отчёт\nкопия паспорта\n` |
| dp-ex-010 | PASS | `остаток: 50\nостаток: 50\n` |
| dp-ex-010/other-data | PASS | `остаток: 5\nостаток: 5\n` |
| dp-ex-010/other-data-2 | PASS | `остаток: 0\nостаток: 0\n` |
| dp-ex-011 | PASS | `в памяти: A-1,A-2\n` |
| dp-ex-011/other-data | PASS | `в памяти: B-7,A-2\n` |
| dp-ex-011/other-data-2 | PASS | `в памяти: A-1\n` |
| dp-ex-012 | PASS | `A-1: принят\nA-2: повторить позже\nA-3: принят\n` |
| dp-ex-012/other-data | PASS | `A-1: принят\nA-2: принят\nA-3: принят\n` |
| dp-ex-012/other-data-2 | PASS | `A-1: повторить позже\nA-2: принят\nA-3: принят\n` |
| dp-ex-013 | PASS | `разведчик: взлетает, сканирует\nбур: копает\n` |
| dp-ex-013/other-data | PASS | `разведчик: сканирует\nбур: копает\n` |
| dp-ex-013/other-data-2 | PASS | `разведчик: ждёт\nбур: копает\n` |
| dp-ex-014 | PASS | `ход 1: Laser 50\nход 2: Laser 50\nход 3: Hammer 10\nход 4: Hammer 10\nочки: 120\n` |
| dp-ex-014/other-data | PASS | `ход 1: Hammer 10\nход 2: Hammer 10\nход 3: Hammer 10\nход 4: Hammer 10\nочки: 40\n` |
| dp-ex-014/other-data-2 | PASS | `ход 1: Laser 50\nход 2: Laser 50\nход 3: Laser 50\nход 4: Laser 50\nочки: 200\n` |
| dp-ex-015 | PASS | `30: True, баланс 70\n500: False, баланс 70\n-50: False, баланс 70\n` |
| dp-ex-015/other-data | PASS | `100: True, баланс 0\n1: False, баланс 0\n` |
| dp-ex-015/other-data-2 | PASS | `0: False, баланс 100\n` |
| dp-ex-016 | PASS | `False\n100 + 10 = 110\n` |
| dp-ex-016/other-data | PASS | `True\n60 + 50 = 110\n` |
| dp-ex-016/other-data-2 | PASS | `False\n100 + 10 = 110\n` |
| dp-ex-017 | PASS | `total;7\ntotal=7\nнеизвестный формат\n` |
| dp-ex-017/other-data | PASS | `total=7\ntotal;7\n` |
| dp-ex-017/other-data-2 | PASS | `неизвестный формат\ntotal=7\n` |
| dp-ex-018 | PASS | `готово: total;12\nготово: {"total":12}\n` |
| dp-ex-018/other-data | PASS | `готово: total;0\nготово: {"total":0}\n` |
| dp-ex-018/other-data-2 | PASS | `готово: total;345\nготово: {"total":345}\n` |
| dp-ex-019 | PASS | `скорпион за укрытием: скала\nволк за укрытием: ель\n` |
| dp-ex-019/other-data | PASS | `волк за укрытием: ель\nволк за укрытием: ель\n` |
| dp-ex-019/other-data-2 | PASS | `скорпион за укрытием: скала\n` |
| dp-ex-020 | PASS | `панель белая, кнопка синяя\nпанель чёрная, кнопка жёлтая\n` |
| dp-ex-020/other-data | PASS | `панель чёрная, кнопка жёлтая\n` |
| dp-ex-020/other-data-2 | PASS | `панель белая, кнопка синяя\nпанель белая, кнопка синяя\n` |
| dp-ex-021 | PASS | `sensor/7: таймаут 5000, повторов 3\n` |
| dp-ex-021/other-data | PASS | `sensor/7: таймаут 1000, повторов 3\n` |
| dp-ex-021/other-data-2 | PASS | `sensor/7: таймаут 5000, повторов 9\n` |
| dp-ex-022 | PASS | `lamp: a\nlamp: a,b\n` |
| dp-ex-022/other-data | PASS | `повторы без таймаута\n` |
| dp-ex-022/other-data-2 | PASS | `нет адреса\n` |
| dp-ex-023 | PASS | `Шаблон: итоги, риски\nОтчёт: итоги, риски, графики\n` |
| dp-ex-023/other-data | PASS | `Шаблон: итоги, риски\nОтчёт: \n` |
| dp-ex-023/other-data-2 | PASS | `Шаблон: итоги, риски\nОтчёт: вывод, риски\n` |
| dp-ex-024 | PASS | `образец: дрон 100, танк 300\nволна: дрон 70, танк 300\n` |
| dp-ex-024/other-data | PASS | `образец: дрон 100, танк 300\nволна: дрон 100, танк 0\n` |
| dp-ex-024/other-data-2 | PASS | `образец: дрон 100, танк 300\nволна: танк 300\n` |
| dp-ex-025 | PASS | `старт\nчитаю настройки\nяркость 80\nяркость 80\nяркость 80\n` |
| dp-ex-025/other-data | PASS | `старт\nчитаю настройки\nяркость 80\n` |
| dp-ex-025/other-data-2 | PASS | `старт\n` |
| dp-ex-026 | PASS | `первая: записей 1, ждали 1\nвторая: записей 1, ждали 1\n` |
| dp-ex-026/other-data | PASS | `первая: записей 1, ждали 1\nвторая: записей 3, ждали 3\n` |
| dp-ex-026/other-data-2 | PASS | `первая: записей 0, ждали 0\nвторая: записей 1, ждали 1\n` |
| dp-ex-027 | PASS | `32F -> 0\n95F -> 35\n212F -> 100\n` |
| dp-ex-027/other-data | PASS | `-40F -> -40\n` |
| dp-ex-027/other-data-2 | PASS | `100F -> 37.8\n0F -> -17.8\n` |
| dp-ex-028 | PASS | `500: Paid\n1500: NotEnoughMoney\n-1: Failed\n` |
| dp-ex-028/other-data | PASS | `1000: Paid\n` |
| dp-ex-028/other-data-2 | PASS | `1001: NotEnoughMoney\n0: Paid\n` |
| dp-ex-029 | PASS | `круг размера 5\nкоробка размера 5\n<круг size="5" />\n<коробка size="5" />\n` |
| dp-ex-029/other-data | PASS | `круг размера 1\nкоробка размера 1\n<круг size="1" />\n<коробка size="1" />\n` |
| dp-ex-029/other-data-2 | PASS | `<круг size="5" />\n<коробка size="5" />\n` |
| dp-ex-030 | PASS | `Speaker: 32\nSpeaker: 0\nLamp: 10\nLamp: 0\n` |
| dp-ex-030/other-data | PASS | `Speaker: 24\nSpeaker: 0\nLamp: 4\nLamp: 0\n` |
| dp-ex-030/other-data-2 | PASS | `Speaker: 56\nSpeaker: 0\nLamp: 10\nLamp: 0\n` |
| dp-ex-031 | PASS | `всего 125\nпустая 0\n` |
| dp-ex-031/other-data | PASS | `всего 620\nпустая 0\n` |
| dp-ex-031/other-data-2 | PASS | `всего 120\nпустая 0\n` |
| dp-ex-032 | PASS | `Станция\n  Обзор\n  Связь\n    Радио\n    Архив …\n  Выход\n` |
| dp-ex-032/other-data | PASS | `Станция\n  Обзор\n  Связь\n    Радио\n    Архив\n      Старые записи\n  Выход\n` |
| dp-ex-032/other-data-2 | PASS | `Станция\n  Обзор\n  Связь …\n  Выход\n` |
| dp-ex-033 | PASS | `ответ на alpha\nget alpha\n` |
| dp-ex-033/other-data | PASS | `ответ на omega\nget omega\n` |
| dp-ex-034 | PASS | `данные dock, чтений 3, вызовов 1\n` |
| dp-ex-034/other-data | PASS | `данные dock, чтений 4, вызовов 1\n` |
| dp-ex-035 | PASS | `Горизонт: свет\nГоризонт: воздух\nГоризонт: связь\n` |
| dp-ex-035/other-data | PASS | `Веста: свет\nВеста: воздух\nВеста: связь\n` |
| dp-ex-036 | PASS | `сбой: диск\n` |
| dp-ex-036/other-data | PASS | `запущено\n` |
| dp-ex-037 | PASS | `6 2\n` |
| dp-ex-037/other-data | PASS | `8 2\n` |
| dp-ex-038 | PASS | `букв 6, объектов 3\n` |
| dp-ex-038/other-data | PASS | `букв 5, объектов 3\n` |
| dp-ex-039 | PASS | `загрузок до чтения 0\nчтений 2, загрузок 1\n` |
| dp-ex-039/other-data | PASS | `загрузок до чтения 0\nчтений 3, загрузок 1\n` |
| dp-ex-040 | PASS | `доступ запрещён\n` |
| dp-ex-040/other-data | PASS | `секретный отчёт\n` |
| dp-ex-041 | PASS | `инженер\n` |
| dp-ex-041/other-data | PASS | `бригадир\n` |
| dp-ex-042 | PASS | `принято\n` |
| dp-ex-042/other-data | PASS | `пусто\n` |
| dp-ex-043 | PASS | `14\n10\n` |
| dp-ex-043/other-data | PASS | `19\n10\n` |
| dp-ex-044 | PASS | `задача 1, задача 2, задача 3\n` |
| dp-ex-044/other-data | PASS | `задача 1, задача 2, задача 3, задача 4\n` |
| dp-ex-045 | PASS | `20\n` |
| dp-ex-045/other-data | PASS | `35\n` |
| dp-ex-046 | PASS | `7\n` |
| dp-ex-046/other-data | PASS | `11\n` |
| dp-ex-047 | PASS | `c,b,a\n` |
| dp-ex-047/other-data | PASS | `z,b,a\n` |
| dp-ex-048 | PASS | `2 4 6 8\n` |
| dp-ex-048/other-data | PASS | `2 4 6 8 10\n` |
| dp-ex-049 | PASS | `вентиляция выключена\n` |
| dp-ex-049/other-data | PASS | `вентиляция работает\n` |
| dp-ex-050 | PASS | `mira ← kai: на связи\nsam ← kai: на связи\n` |
| dp-ex-050/other-data | PASS | `kai ← mira: на связи\nsam ← mira: на связи\n` |
| dp-ex-051 | PASS | `план\n` |
| dp-ex-051/other-data | PASS | `маршрут\n` |
| dp-ex-052 | PASS | `карта\nкарта,фонарь\n` |
| dp-ex-052/other-data | PASS | `карта\nкарта,компас\n` |
| dp-ex-053 | PASS | `счёт 7\nсчёт 14\n` |
| dp-ex-053/other-data | PASS | `счёт 4\nсчёт 8\n` |
| dp-ex-054 | PASS | `получено a\nконец\n` |
| dp-ex-054/other-data | PASS | `получено z\nконец\n` |
| dp-ex-055 | PASS | `отказ\n` |
| dp-ex-055/other-data | PASS | `оплачен\n` |
| dp-ex-056 | PASS | `открыта\nотказ\n` |
| dp-ex-056/other-data | PASS | `открыта\nзакрыта\nоткрыта\n` |
| dp-ex-057 | PASS | `170\n` |
| dp-ex-057/other-data | PASS | `260\n` |
| dp-ex-058 | PASS | `0\n` |
| dp-ex-058/other-data | PASS | `150\n` |
| dp-ex-059 | PASS | `сохранено 3\n` |
| dp-ex-059/other-data | PASS | `сохранено 2\n` |
| dp-ex-060 | PASS | `пустой ввод\n` |
| dp-ex-060/other-data | PASS | `сохранено 2\n` |
| dp-ex-061 | PASS | `12\n` |
| dp-ex-061/other-data | PASS | `32\n` |
| dp-ex-062 | PASS | `(9 - 2)\n7\n` |
| dp-ex-062/other-data | PASS | `(9 - 6)\n3\n` |
| dp-ex-063 | PASS | `True\n` |
| dp-ex-063/other-data | PASS | `False\n` |
| dp-ex-064 | PASS | `вход\n` |
| dp-ex-064/other-data | PASS | `отказ\n` |
| dp-ex-065 | PASS | `нет такого\n` |
| dp-ex-065/other-data | PASS | `насос\n` |
| dp-ex-066 | PASS | `True\nFalse\n1\n` |
| dp-ex-066/other-data | PASS | `True\nTrue\n2\n` |
| dp-ex-067 | PASS | `100 0\n70 30\n` |
| dp-ex-067/other-data | PASS | `100 0\n90 10\n` |
| dp-ex-068 | PASS | `False 100 0\n` |
| dp-ex-068/other-data | PASS | `True 60 40\n` |
| dp-ex-069 | PASS | `40\n` |
| dp-ex-069/other-data | PASS | `40\n250\n` |
| dp-ex-070 | PASS | `False\nTrue\n` |
| dp-ex-070/other-data | PASS | `True\nTrue\n` |
| dp-ex-071 | PASS | `2\n2\n` |
| dp-ex-071/other-data | PASS | `2\n2\n2\n2\n` |
| dp-ex-072 | PASS | `a=2\nb=1\n` |
| dp-ex-072/other-data | PASS | `x=3\ny=1\n` |
| dp-ex-073 | PASS | `ошибка: вес меньше нуля\n` |
| dp-ex-073/other-data | PASS | `вес 6\n` |
| dp-ex-074 | PASS | `ошибка: не число\n` |
| dp-ex-074/other-data | PASS | `итог 24\n` |
| dp-ex-075 | PASS | `A: забронирован\n` |
| dp-ex-075/other-data | PASS | `B: забронирован\n` |
| dp-ex-076 | PASS | `бронь A; бронь B\n` |
| dp-ex-076/other-data | PASS | `бронь C; бронь B\n` |
| dp-ex-077 | PASS | `топливо: 40\n` |
| dp-ex-077/other-data | PASS | `топливо: 55\n` |
| dp-ex-078 | PASS | `никого\n` |
| dp-ex-078/other-data | PASS | `людей: 3\n` |
| dp-ex-079 | PASS | `станция Горизонт\n` |
| dp-ex-079/other-data | PASS | `станция Веста\n` |
| dp-ex-080 | PASS | `топливо 40, людей 3\n` |
| dp-ex-080/other-data | PASS | `топливо 75, людей 3\n` |
| dp-ex-081 | PASS | `80\n` |
| dp-ex-081/other-data | PASS | `180\n` |
| dp-ex-082 | PASS | `100\n` |
| dp-ex-082/other-data | PASS | `200\n` |
| dp-ex-083 | PASS | `100\n` |
| dp-ex-083/other-data | PASS | `90\n` |
| dp-ex-084 | PASS | `212\n` |
| dp-ex-084/other-data | PASS | `1070\n` |
| dp-ex-085 | PASS | `открыта\n` |
| dp-ex-085/other-data | PASS | `закрыта\n` |
| dp-ex-086 | PASS | `[Горизонт] готово\n` |
| dp-ex-086/other-data | PASS | `[Горизонт] ждём\n` |
| dp-ex-087 | PASS | `панель\n` |
| dp-ex-087/other-data | PASS | `панель\nрадио\n` |
| dp-ex-088 | PASS | `панель: отправлено\nрадио: нет связи\nсвязь: отправлено\n` |
| dp-ex-088/other-data | PASS | `панель: отправлено\nрадио: отправлено\nсвязь: нет связи\n` |
| dp-ex-089 | PASS | `уже отправлен\n` |
| dp-ex-089/other-data | PASS | `отменён\n` |
| dp-ex-090 | PASS | `New=2\nPaid=1\n` |
| dp-ex-090/other-data | PASS | `New=1\nShipped=2\n` |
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

Итог: **955/955**.

Повторить: `npm run content:verify-dotnet`.