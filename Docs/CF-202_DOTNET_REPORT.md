# CF-202 — .NET эталонные решения

Проверено: 2027-01-01T15:59:40.930Z. Цель: .NET 11, отдельная консольная программа и процесс для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.

| ID | Результат | Ожидаемый stdout |
|---|---|---|
| adv-ex-001 | PASS | `2\n` |
| adv-ex-001/other-data | PASS | `1\n` |
| adv-ex-001/other-data-2 | PASS | `3\n` |
| adv-ex-002 | PASS | `2\n` |
| adv-ex-002/other-data | PASS | `3\n` |
| adv-ex-003 | PASS | `фильтр,насос\n` |
| adv-ex-003/other-data | PASS | `кабель\n` |
| adv-ex-003/other-data-2 | PASS | `\n` |
| adv-ex-004 | PASS | `1 2 фильтр,насос\n` |
| adv-ex-004/other-data | PASS | `1 2 фильтр,клапан\n` |
| adv-ex-005 | PASS | `2,3 -> 3,3\n` |
| adv-ex-005/other-data | PASS | `-1,0 -> 0,0\n` |
| adv-ex-006 | PASS | `3 4\n` |
| adv-ex-006/other-data | PASS | `5 6\n` |
| adv-ex-006/other-data-2 | PASS | `0 1\n` |
| adv-ex-007 | PASS | `12\n` |
| adv-ex-007/other-data | PASS | `8\n` |
| adv-ex-007/other-data-2 | PASS | `0\n` |
| adv-ex-008 | PASS | `40,15,70\n` |
| adv-ex-008/other-data | PASS | `11,9\n` |
| adv-ex-008/other-data-2 | PASS | `15,9,5\n` |
| adv-ex-009 | PASS | `True\n` |
| adv-ex-009/other-data | PASS | `False\n` |
| adv-ex-009/other-data-2 | PASS | `True\n` |
| adv-ex-010 | PASS | `ошибка: min\n` |
| adv-ex-010/other-data | PASS | `1..5\n` |
| adv-ex-010/other-data-2 | PASS | `3..3\n` |
| adv-ex-011 | PASS | `4\n` |
| adv-ex-011/other-data | PASS | `7\n` |
| adv-ex-011/other-data-2 | PASS | `нет смены\n` |
| adv-ex-012 | PASS | `не найден\n` |
| adv-ex-012/other-data | PASS | `уровень 4\n` |
| adv-ex-013 | PASS | `3 4\n` |
| adv-ex-013/other-data | PASS | `8 9\n` |
| adv-ex-014 | PASS | `0 1 2 ` |
| adv-ex-014/other-data | PASS | `0 1 2 3 ` |
| adv-ex-014/other-data-2 | PASS | `0 ` |
| adv-ex-015 | PASS | `0;1;2;\n` |
| adv-ex-015/other-data | PASS | `0;1;2;3;4;\n` |
| adv-ex-015/other-data-2 | PASS | `\n` |
| adv-ex-016 | PASS | `3 5 6 ` |
| adv-ex-016/other-data | PASS | `18 1 ` |
| adv-ex-017 | PASS | `9\n` |
| adv-ex-017/other-data | PASS | `30\n` |
| adv-ex-017/other-data-2 | PASS | `0\n` |
| adv-ex-018 | PASS | `4 14\n` |
| adv-ex-018/other-data | PASS | `7 17\n` |
| adv-ex-019 | PASS | `99,0,12,42\n` |
| adv-ex-019/other-range | PASS | `5,6,0,8,9\n` |
| adv-ex-020 | PASS | `19\n` |
| adv-ex-020/empty-at-end | PASS | `0\n` |
| adv-ex-020/one-reading | PASS | `99\n` |
| adv-ex-021 | PASS | `1,4,6,4\n` |
| adv-ex-021/other-data | PASS | `2,4,6,4\n` |
| adv-ex-021/other-data-2 | PASS | `1,2,3,4\n` |
| adv-ex-022 | PASS | `1,2 9\n` |
| adv-ex-022/other-data | PASS | `1,2 0\n` |
| adv-ex-023 | PASS | `3\n` |
| adv-ex-023/other-data | PASS | `6\n` |
| adv-ex-023/other-data-2 | PASS | `1\n` |
| adv-ex-024 | PASS | `сбой\n0\n` |
| adv-ex-024/other-data | PASS | `готово\n0\n` |
| adv-ex-025 | PASS | `есть\nнет\n` |
| adv-ex-025/other-data | PASS | `есть\nесть\nнет\n` |
| adv-ex-025/other-data-2 | PASS | `есть\nесть\n` |
| adv-ex-026 | PASS | `False 4\n` |
| adv-ex-026/other-data | PASS | `True 2\n` |
| adv-ex-026/other-data-2 | PASS | `False 0\n` |
| adv-ex-027 | PASS | `тревога\nпроверка\nотчёт\n` |
| adv-ex-027/other-data | PASS | `проверка\nотчёт\nтревога\n` |
| adv-ex-027/other-data-2 | PASS | `проверка\nтревога\nотчёт\n` |
| adv-ex-028 | PASS | `насос\nклапан\nдатчик\n` |
| adv-ex-028/other-data | PASS | `B\nA\nC\n` |
| adv-ex-029 | PASS | `1 4\n` |
| adv-ex-029/other-data | PASS | `1 6\n` |
| adv-ex-030 | PASS | `1,4,9\n` |
| adv-ex-030/other-data | PASS | `1,4,9,16\n` |
| adv-ex-030/other-data-2 | PASS | `\n` |
| adv-ex-031 | PASS | `10 99\n` |
| adv-ex-031/other-data | PASS | `10 50\n` |
| adv-ex-032 | PASS | `7\n` |
| adv-ex-032/other-data | PASS | `-1\n` |
| adv-ex-032/other-data-2 | PASS | `-1\n` |
| adv-ex-033 | PASS | `1,4,9\n` |
| adv-ex-033/other-data | PASS | `1,4,9,16,25\n` |
| adv-ex-033/other-data-2 | PASS | `\n` |
| adv-ex-034 | PASS | `6 3\n` |
| adv-ex-034/other-data | PASS | `10 5\n` |
| adv-ex-034/other-data-2 | PASS | `2 1\n` |
| adv-ex-035 | PASS | `Мира Кай Рен ` |
| adv-ex-035/other-data | PASS | `Рен Мира Кай ` |
| adv-ex-036 | PASS | `-1,0,2147483647\n` |
| adv-ex-036/other-data | PASS | `-1,0,100\n` |
| adv-ex-036/other-data-2 | PASS | `-2147483648,-1,0\n` |
| adv-ex-037 | PASS | `4 10 4\n` |
| adv-ex-037/other-data | PASS | `6 21 6\n` |
| adv-ex-037/other-data-2 | PASS | `0 0 0\n` |
| adv-ex-038 | PASS | `5,7\n` |
| adv-ex-038/other-data | PASS | `3,8\n` |
| adv-ex-039 | PASS | `A 5\nB 1\n` |
| adv-ex-039/other-data | PASS | `A 1\nC 5\n` |
| adv-ex-039/other-data-2 | PASS | `B -4\n` |
| adv-ex-040 | PASS | `2,5,5,9\n` |
| adv-ex-040/other-data | PASS | `7,7,8\n` |
| adv-ex-040/other-data-2 | PASS | `-5,-5,-1\n` |
| adv-ex-041 | PASS | `температура\nнеизвестный\nдавление\n` |
| adv-ex-041/other-data | PASS | `неизвестный\nдавление\n` |
| adv-ex-042 | PASS | `1 12\n2 0\n` |
| adv-ex-042/other-data | PASS | `1 0\n2 3\n` |
| adv-ex-042/other-data-2 | PASS | `1 0\n2 -1\n` |
| adv-ex-043 | PASS | `Кай:фильтр,Рен:насос,Рен:кабель\n` |
| adv-ex-043/other-data | PASS | `Кай:фильтр,Рен:клапан,Рен:кабель\n` |
| adv-ex-044 | PASS | `1,2,3\n` |
| adv-ex-044/other-data | PASS | `7,8,9\n` |
| adv-ex-044/other-data-2 | PASS | `0\n` |
| adv-ex-045 | PASS | `0\n` |
| adv-ex-045/other-data | PASS | `9\n` |
| adv-ex-046 | PASS | `3 18\n` |
| adv-ex-046/other-data | PASS | `2 2\n` |
| adv-ex-046/other-data-2 | PASS | `0 0\n` |
| adv-ex-047 | PASS | `4,6,8\n` |
| adv-ex-047/other-data | PASS | `6,8\n` |
| adv-ex-047/other-data-2 | PASS | `\n` |
| adv-ex-048 | PASS | `4,6,8\n` |
| adv-ex-048/other-data | PASS | `3,4,5,6,7,8\n` |
| adv-ex-049 | PASS | `сбой насоса\n` |
| adv-ex-049/other-data | PASS | `всё в порядке\n` |
| adv-ex-050 | PASS | `насос\nклапан\n` |
| adv-ex-050/other-data | PASS | `насос\nдатчик\n` |
| adv-ex-051 | PASS | `3\n` |
| adv-ex-051/other-data | PASS | `5\n` |
| adv-ex-051/other-data-2 | PASS | `10\n` |
| adv-ex-052 | PASS | `отмена\n` |
| adv-ex-052/other-data | PASS | `работаю\n` |
| adv-ex-053 | PASS | `1,2\n` |
| adv-ex-053/other-data | PASS | `5,9\n` |
| adv-ex-054 | PASS | `40\n` |
| adv-ex-054/other-data | PASS | `15\n` |
| adv-ex-054/other-data-2 | PASS | `0\n` |
| adv-ex-055 | PASS | `дальний\n` |
| adv-ex-055/other-data | PASS | `ближний\n` |
| adv-ex-056 | PASS | `резерв\n` |
| adv-ex-056/other-data | PASS | `нет ответа\n` |
| adv-ex-057 | PASS | `6\n` |
| adv-ex-057/other-data | PASS | `21\n` |
| adv-ex-057/other-data-2 | PASS | `0\n` |
| adv-ex-058 | PASS | `3\n` |
| adv-ex-058/other-data | PASS | `5\n` |
| adv-ex-058/other-data-2 | PASS | `1\n` |
| adv-ex-059 | PASS | `таймаут\n` |
| adv-ex-059/other-data | PASS | `ответ\n` |
| adv-ex-060 | PASS | `таймаут\n` |
| adv-ex-060/other-data | PASS | `отменено\n` |
| adv-ex-061 | PASS | `2\n` |
| adv-ex-061/other-data | PASS | `12\n` |
| adv-ex-062 | PASS | `8\n` |
| adv-ex-062/other-data | PASS | `14\n` |
| adv-ex-062/other-data-2 | PASS | `0\n` |
| adv-ex-063 | PASS | `6 4 10\n` |
| adv-ex-063/other-data | PASS | `1 9 10\n` |
| adv-ex-064 | PASS | `не хватает\n10\n` |
| adv-ex-064/other-data | PASS | `выдано\n4\n` |
| adv-ex-064/other-data-2 | PASS | `выдано\n0\n` |
| adv-ex-065 | PASS | `5\n` |
| adv-ex-065/other-data | PASS | `12\n` |
| adv-ex-066 | PASS | `9\n` |
| adv-ex-066/other-data | PASS | `12\n` |
| adv-ex-066/other-data-2 | PASS | `0\n` |
| adv-ex-067 | PASS | `2\n` |
| adv-ex-067/other-data | PASS | `4\n` |
| adv-ex-067/other-data-2 | PASS | `5\n` |
| adv-ex-068 | PASS | `сбой\n1\n` |
| adv-ex-068/other-data | PASS | `готово\n1\n` |
| adv-ex-069 | PASS | `2\n` |
| adv-ex-069/other-data | PASS | `1\n` |
| adv-ex-069/other-data-2 | PASS | `0\n` |
| adv-ex-070 | PASS | `70 70 1\n` |
| adv-ex-070/other-data | PASS | `20 20 1\n` |
| adv-ex-071 | PASS | `6\n` |
| adv-ex-071/other-data | PASS | `15\n` |
| adv-ex-071/other-data-2 | PASS | `0\n` |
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
| adv-ex-077/other-data-2 | PASS | `0\n` |
| adv-ex-078 | PASS | `5 3\n` |
| adv-ex-078/other-data | PASS | `0 0\n` |
| adv-ex-078/other-data-2 | PASS | `2 1\n` |
| adv-ex-079 | PASS | `{"Level":3,"Name":"base"}\nTrue\n` |
| adv-ex-079/other-data | PASS | `{"Level":0,"Name":"base"}\nTrue\n` |
| adv-ex-080 | PASS | `"3;4" Point { X = 3, Y = 4 }\n` |
| adv-ex-080/other-data | PASS | `"-1;7" Point { X = -1, Y = 7 }\n` |
| adv-ex-080/other-data-2 | PASS | `"0;0" Point { X = 0, Y = 0 }\n` |
| adv-ex-081 | PASS | `2 21 C\n` |
| adv-ex-081/other-data | PASS | `2 -5 C\n` |
| adv-ex-082 | PASS | `версия 7\n` |
| adv-ex-082/other-data | PASS | `прочитано\n` |
| adv-ex-082/other-data-2 | PASS | `версия 0\n` |
| adv-ex-083 | PASS | `отклонено\n` |
| adv-ex-083/other-data | PASS | `уровень 3\n` |
| adv-ex-083/other-data-2 | PASS | `уровень 1\n` |
| adv-ex-084 | PASS | `повреждено\n` |
| adv-ex-084/other-data | PASS | `2\n` |
| adv-ex-085 | PASS | `0\n` |
| adv-ex-085/other-data | PASS | `1\n` |
| adv-ex-085/other-data-2 | PASS | `1\n` |
| adv-ex-086 | PASS | `42 True\n` |
| adv-ex-086/other-data | PASS | `7 True\n` |
| adv-ex-087 | PASS | `в срок\n` |
| adv-ex-087/other-data | PASS | `просрочено\n` |
| adv-ex-087/other-data-2 | PASS | `в срок\n` |
| adv-ex-088 | PASS | `1\n` |
| adv-ex-088/other-data | PASS | `0\n` |
| adv-ex-089 | PASS | `3 0\n` |
| adv-ex-089/other-data | PASS | `6 0\n` |
| adv-ex-090 | PASS | `нет\n` |
| adv-ex-090/other-data | PASS | `1\n` |
| adv-ex-091 | PASS | `True\n` |
| adv-ex-091/other-data | PASS | `False\n` |
| adv-ex-091/other-data-2 | PASS | `True\n` |
| adv-ex-092 | PASS | `False\n` |
| adv-ex-092/other-data | PASS | `True\n` |
| adv-ex-093 | PASS | `event=login user=mira\n` |
| adv-ex-093/other-data | PASS | `event=login user=ren\n` |
| adv-ex-094 | PASS | `user=mira\ntoken=***\nsize=6\n` |
| adv-ex-094/other-data | PASS | `user=mira\ntoken=***\nsize=3\n` |
| adv-ex-095 | PASS | `True 5050\n` |
| adv-ex-095/other-data | PASS | `True 500500\n` |
| adv-ex-095/other-data-2 | PASS | `True 0\n` |
| adv-ex-096 | PASS | `701 True\n` |
| adv-ex-096/other-data | PASS | `6 True\n` |
| adv-ex-096/other-data-2 | PASS | `1024 True\n` |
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
| adv-ex-101/other-data-2 | PASS | `False\n` |
| adv-ex-102 | PASS | `норма\n` |
| adv-ex-102/other-data | PASS | `тревога\n` |
| adv-ex-103 | PASS | `N-1 5 C\n` |
| adv-ex-103/other-data | PASS | `N-1 9 C\n` |
| adv-ex-104 | PASS | `нет поля: Unit\n` |
| adv-ex-104/other-data | PASS | `нет поля: Value\n` |
| adv-ex-104/other-data-2 | PASS | `ок\n` |
| adv-ex-105 | PASS | `2\n` |
| adv-ex-105/other-data | PASS | `1\n2\n` |
| adv-ex-106 | PASS | `1\n` |
| adv-ex-106/other-data | PASS | `0\n` |
| adv-ex-106/other-data-2 | PASS | `1\n` |
| adv-ex-107 | PASS | `pong\n` |
| adv-ex-107/other-data | PASS | `нет команды\n` |
| adv-ex-108 | PASS | `pong\nполдень\n` |
| adv-ex-108/other-data | PASS | `полдень\nнет команды\n` |
| adv-ex-109 | PASS | `итого 5\n` |
| adv-ex-109/other-data | PASS | `итого 11\n` |
| adv-ex-110 | PASS | `8\n` |
| adv-ex-110/other-data | PASS | `7\n` |
| adv-ex-110/other-data-2 | PASS | `0\n` |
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
| adv-ex-115/other-data-2 | PASS | `80\n` |
| adv-ex-116 | PASS | `70\n70\n` |
| adv-ex-116/other-data | PASS | `95\n95\n` |
| adv-ex-117 | PASS | `всего 12\n` |
| adv-ex-117/other-data | PASS | `всего 11\n` |
| adv-ex-117/other-data-2 | PASS | `всего 0\n` |
| adv-ex-118 | PASS | `True 3\n` |
| adv-ex-118/other-data | PASS | `True 5\n` |
| adv-ex-119 | PASS | `pump=8\nvalve=7\n` |
| adv-ex-119/other-data | PASS | `a=2\nb=1\n` |
| adv-ex-119/other-data-2 | PASS | `b=-3\n` |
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
| alg-ex-021 | PASS | `3 1 4 1 5\nвместимость 8, копирований 6\n` |
| alg-ex-021/other-data | PASS | `3 1\nвместимость 2, копирований 0\n` |
| alg-ex-021/other-data-2 | PASS | `1 2 3 4 5 6 7 8 9\nвместимость 16, копирований 14\n` |
| alg-ex-022 | PASS | `20 40\nудалено 3\n` |
| alg-ex-022/other-data | PASS | `\nудалено 3\n` |
| alg-ex-022/other-data-2 | PASS | `10 90\nудалено 0\n` |
| alg-ex-023 | PASS | `Порт → Рынок → Депо\n` |
| alg-ex-023/other-data | PASS | `Депо\n` |
| alg-ex-023/other-data-2 | PASS | `D → C → B → A\n` |
| alg-ex-024 | PASS | `цикл с узла 2\n` |
| alg-ex-024/other-data | PASS | `цикла нет\n` |
| alg-ex-024/other-data-2 | PASS | `цикл с узла 0\n` |
| alg-ex-024/other-data-3 | PASS | `цикл с узла 0\n` |
| alg-ex-025 | PASS | `ошибка в символе 11\n` |
| alg-ex-025/other-data | PASS | `верно\n` |
| alg-ex-025/other-data-2 | PASS | `не закрыто: 2\n` |
| alg-ex-025/other-data-3 | PASS | `ошибка в символе 1\n` |
| alg-ex-026 | PASS | `16\n` |
| alg-ex-026/other-data | PASS | `18\n` |
| alg-ex-026/other-data-2 | PASS | `42\n` |
| alg-ex-026/other-data-3 | PASS | `-5\n` |
| alg-ex-027 | PASS | `Вера, Марк, Кай\n` |
| alg-ex-027/other-data | PASS | `Кай, Вера\n` |
| alg-ex-027/other-data-2 | PASS | `A, C, B\n` |
| alg-ex-028 | PASS | `6 9 7 \| сумма 22\n` |
| alg-ex-028/other-data | PASS | `5 8 \| сумма 13\n` |
| alg-ex-028/other-data-2 | PASS | `5 6 7 \| сумма 18\n` |
| alg-ex-028/other-data-3 | PASS | `-4 4 0 \| сумма 0\n` |
| alg-ex-029 | PASS | `забрали 2\nзабрали 0\nосталось: 1 \n` |
| alg-ex-029/other-data | PASS | `забрали 1\nосталось: 3 2 \n` |
| alg-ex-029/other-data-2 | PASS | `забрали 7\nзабрали 9\nосталось: 8 \n` |
| alg-ex-030 | PASS | `5 5 5 5 4\nсравнений 10\n` |
| alg-ex-030/other-data | PASS | `9 8 7 6 5\nсравнений 7\n` |
| alg-ex-030/other-data-2 | PASS | `-3\nсравнений 4\n` |
| alg-ex-031 | PASS | `лампа: 3\nнасос: 2\nклапан: 1\nбольше всего: лампа\n` |
| alg-ex-031/other-data | PASS | `b: 2\na: 2\nбольше всего: b\n` |
| alg-ex-031/other-data-2 | PASS | `x: 1\nбольше всего: x\n` |
| alg-ex-032 | PASS | `0 3\n` |
| alg-ex-032/other-data | PASS | `0 2\n` |
| alg-ex-032/other-data-2 | PASS | `нет\n` |
| alg-ex-032/other-data-3 | PASS | `0 1\n` |
| alg-ex-033 | PASS | `опись: 7 3 9\nповторы: 7 3\n` |
| alg-ex-033/other-data | PASS | `опись: 1 2 3\nповторы: нет\n` |
| alg-ex-033/other-data-2 | PASS | `опись: 5\nповторы: 5\n` |
| alg-ex-034 | PASS | `общие: 3 7\nпроверок 4\n` |
| alg-ex-034/other-data | PASS | `общие: 9 7 3\nпроверок 3\n` |
| alg-ex-034/other-data-2 | PASS | `общие: \nпроверок 2\n` |
| alg-ex-035 | PASS | `1 0 2 1 1\nсамая полная: 2\n` |
| alg-ex-035/other-data | PASS | `4 0 0 0 0\nсамая полная: 4\n` |
| alg-ex-035/other-data-2 | PASS | `0 0 1 0 0\nсамая полная: 1\n` |
| alg-ex-036 | PASS | `154 587 967 105 731 \| коллизий 0\n` |
| alg-ex-036/other-data | PASS | `78 108 \| коллизий 0\n` |
| alg-ex-036/other-data-2 | PASS | `77 78 79 108 109 110 \| коллизий 0\n` |
| alg-ex-037 | PASS | `(3, 5): 3\n(1, 2): 1\n` |
| alg-ex-037/other-data | PASS | `(0, 0): 2\n` |
| alg-ex-037/other-data-2 | PASS | `(1, 2): 1\n(2, 1): 1\n` |
| alg-ex-038 | PASS | `панелей 2\nA-7: 3\nB-1: 1\n` |
| alg-ex-038/other-data | PASS | `панелей 1\nx-1-2: 3\n` |
| alg-ex-038/other-data-2 | PASS | `панелей 3\nq: 1\nw: 1\ne: 1\n` |
| alg-ex-039 | PASS | `11\n20\nнет\nзаписей 2\n` |
| alg-ex-039/other-data | PASS | `1\n9\n3\nзаписей 3\n` |
| alg-ex-039/other-data-2 | PASS | `нет\n7\nзаписей 1\n` |
| alg-ex-040 | PASS | `корзин 8, самая длинная 2, найдено 6\n` |
| alg-ex-040/other-data | PASS | `корзин 4, самая длинная 1, найдено 2\n` |
| alg-ex-040/other-data-2 | PASS | `корзин 16, самая длинная 3, найдено 9\n` |
| alg-ex-041 | PASS | `1 4 2 5\n1 2 4 5\n1 2 4 5\nобменов 4\n` |
| alg-ex-041/other-data | PASS | `1 2 3\n1 2 3\nобменов 0\n` |
| alg-ex-041/other-data-2 | PASS | `3 -1 3\n-1 3 3\nобменов 2\n` |
| alg-ex-042 | PASS | `1 2 3 4 5\nпроходов 2, сравнений 7\n` |
| alg-ex-042/other-data | PASS | `1 2 3 4 5 6\nпроходов 1, сравнений 5\n` |
| alg-ex-042/other-data-2 | PASS | `1 2 3 4\nпроходов 3, сравнений 6\n` |
| alg-ex-043 | PASS | `10 13 14 29 37\nобменов 3\n` |
| alg-ex-043/other-data | PASS | `1 2 3\nобменов 0\n` |
| alg-ex-043/other-data-2 | PASS | `1 2 2\nобменов 1\n` |
| alg-ex-044 | PASS | `1 2 3 4 5 6\nсдвигов 1\n` |
| alg-ex-044/other-data | PASS | `1 2 3\nсдвигов 0\n` |
| alg-ex-044/other-data-2 | PASS | `1 2 3 4\nсдвигов 6\n` |
| alg-ex-044/other-data-3 | PASS | `2 5 5 5\nсдвигов 3\n` |
| alg-ex-045 | PASS | `1 2 5 5 7 9 12 15\n` |
| alg-ex-045/other-data | PASS | `1 1 5 7 12 15\n` |
| alg-ex-045/other-data-2 | PASS | `1 5 7 10 12 15 20\n` |
| alg-ex-045/other-data-3 | PASS | `-7 -7 1 3 5 7 12 15\n` |
| alg-ex-046 | PASS | `A2031 D2031 B2045 C2045\n` |
| alg-ex-046/other-data | PASS | `x1 y1 z1\n` |
| alg-ex-046/other-data-2 | PASS | `c1 b2 d2 a3 e3\n` |
| alg-ex-047 | PASS | `опора 5 на месте 2, верно: True\n` |
| alg-ex-047/other-data | PASS | `опора 3 на месте 2, верно: True\n` |
| alg-ex-047/other-data-2 | PASS | `опора 3 на месте 0, верно: True\n` |
| alg-ex-047/other-data-3 | PASS | `опора 4 на месте 1, верно: True\n` |
| alg-ex-048 | PASS | `0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 5\nв пределе\n` |
| alg-ex-048/other-data | PASS | `1 1 1 1 1 1 1 1 1 1 1 1\nв пределе\n` |
| alg-ex-048/other-data-2 | PASS | `1 1 1 2 2 2 2 2 3 3\nв пределе\n` |
| alg-ex-049 | PASS | `9 4 5 1 3 2\nкуча: True\n` |
| alg-ex-049/other-data | PASS | `7 5 6 4 2 1 3\nкуча: True\n` |
| alg-ex-049/other-data-2 | PASS | `2 1\nкуча: True\n` |
| alg-ex-050 | PASS | `готовый: вставки 63, куча 593\nобратный: вставки 2016, куча 525\nслучайный: вставки 1090, куча 570\n` |
| alg-ex-050/other-data | PASS | `готовый: вставки 199, куча 2587\nобратный: вставки 19900, куча 2275\nслучайный: вставки 9730, куча 2473\n` |
| alg-ex-050/other-data-2 | PASS | `готовый: вставки 2, куча 3\nобратный: вставки 3, куча 3\nслучайный: вставки 3, куча 3\n` |
| alg-ex-201 | PASS | `9 7 5 5 3 2\n` |
| alg-ex-201/other-data | PASS | `9 9 5 5 5 3 1\n` |
| alg-ex-201/other-data-2 | PASS | `10 9 5 5 3\n` |
| alg-ex-202 | PASS | `[книга]\n` |
| alg-ex-202/other-data | PASS | `[ac]\n` |
| alg-ex-202/other-data-2 | PASS | `[]\n` |
| alg-ex-203 | PASS | `0 3 9 0 \| долго ждали: 1\n` |
| alg-ex-203/other-data | PASS | `0 0 0 0 \| долго ждали: 0\n` |
| alg-ex-203/other-data-2 | PASS | `0 5 12 16 \| долго ждали: 2\n` |
| alg-ex-204 | PASS | `с ночи 4, худшая 33\n` |
| alg-ex-204/other-data | PASS | `с ночи 1, худшая 30\n` |
| alg-ex-204/other-data-2 | PASS | `с ночи 1, худшая 5\n` |
| alg-ex-205 | PASS | `Порт — A1, A2\nРынок — B7\n` |
| alg-ex-205/other-data | PASS | `Мост — C1\n` |
| alg-ex-205/other-data-2 | PASS | `Б — 1, 3\nА — 2, 4\n` |
| alg-ex-206 | PASS | `с 3, подряд 4\n` |
| alg-ex-206/other-data | PASS | `с 1, подряд 1\n` |
| alg-ex-206/other-data-2 | PASS | `с 1, подряд 2\n` |
| alg-ex-207 | PASS | `Orion\nMAST\nKai\nповторов 3\n` |
| alg-ex-207/other-data | PASS | `a\nB\nc\nповторов 0\n` |
| alg-ex-207/other-data-2 | PASS | `Zed\nповторов 3\n` |
| alg-ex-208 | PASS | `12: 2\n7: 3\n17: 4\n4: 0\n` |
| alg-ex-208/other-data | PASS | `5: 0\n10: 1\n15: 2\n20: 3\n25: 4\n30: нет места\n` |
| alg-ex-208/other-data-2 | PASS | `9: 4\n` |
| alg-ex-209 | PASS | `2 и 3\nпервая\n` |
| alg-ex-209/other-data | PASS | `6 и 3\nвторая\n` |
| alg-ex-209/other-data-2 | PASS | `0 и 3\nпервая\n` |
| alg-ex-209/other-data-3 | PASS | `3 и 3\nлюбая\n` |
| alg-ex-210 | PASS | `2 клапан\n3 насос\n7 насос\n7 насос\n7 клапан\n19 клапан\n20 насос\n` |
| alg-ex-210/other-data | PASS | `2 клапан\n7 клапан\n19 клапан\n30 насос\n` |
| alg-ex-210/other-data-2 | PASS | `1 насос\n2 насос\n2 клапан\n7 клапан\n19 клапан\n` |
| alg-ex-211 | PASS | `44\n` |
| alg-ex-211/other-data | PASS | `5\n` |
| alg-ex-211/other-data-2 | PASS | `12\n` |
| alg-ex-211/other-data-3 | PASS | `58\n` |
| alg-ex-212 | PASS | `1 Mark 9\n1 Dasha 3\n1 Zoya 3\n2 Kai 5\n` |
| alg-ex-212/other-data | PASS | `1 a 1\n1 b 1\n` |
| alg-ex-212/other-data-2 | PASS | `2 z 7\n2 y 1\n3 x 1\n` |
| asp-ex-001 | PASS | `GET /time\n200 OK\n06:40\n` |
| asp-ex-001/other-data | PASS | `GET /\n200 OK\nСправочная слушает\n\nGET /time\n200 OK\n06:40\n\nGET /date\n404 Not Found\n` |
| asp-ex-002 | PASS | `GET /station\n200 OK\n{"name":"Полярная","tracks":4}\n` |
| asp-ex-002/other-data | PASS | `GET /station\n200 OK\n{"name":"Полярная","tracks":4}\n\nGET /stations\n404 Not Found\n` |
| asp-ex-003 | PASS | `GET /trains/7\n200 OK\nПоезд 7\n\nGET /trains/12\n200 OK\nПоезд 12\n` |
| asp-ex-003/other-data | PASS | `GET /trains/301\n200 OK\nПоезд 301\n\nGET /trains/x\n400 Bad Request\n` |
| asp-ex-004 | PASS | `GET /trains/7/cars/3\n200 OK\nПоезд 7, вагон 3\n\nGET /trains/7/cars/0\n404 Not Found\n` |
| asp-ex-004/other-data | PASS | `GET /trains/12/cars/1\n200 OK\nПоезд 12, вагон 1\n\nGET /trains/abc/cars/1\n404 Not Found\n` |
| asp-ex-005 | PASS | `GET /tickets?to=Маяк\n200 OK\nБилетов: 1, куда: Маяк\n\nGET /tickets?to=Порт&count=4\n200 OK\nБилетов: 4, куда: Порт\n` |
| asp-ex-005/other-data | PASS | `GET /tickets?count=2\n400 Bad Request\n\nGET /tickets?to=Депо&count=много\n400 Bad Request\n` |
| asp-ex-006 | PASS | `POST /repairs\n200 OK\nНасос x2: 300\n` |
| asp-ex-006/other-data | PASS | `POST /repairs\n200 OK\nЛампа x10: 70\n\nPOST /repairs\n400 Bad Request\n` |
| asp-ex-007 | PASS | `GET /books/1\n200 OK\n"Лоция"\n\nGET /books/5\n404 Not Found\n` |
| asp-ex-007/other-data | PASS | `GET /books/2\n200 OK\n"Сигналы"\n\nGET /books/0\n404 Not Found\n` |
| asp-ex-008 | PASS | `DELETE /loans/1\n204 No Content\n\nDELETE /loans/1\n404 Not Found\n` |
| asp-ex-008/other-data | PASS | `DELETE /loans/2\n409 Conflict\n"Сначала штраф"\n\nDELETE /loans/7\n404 Not Found\n` |
| asp-ex-009 | PASS | `PUT /menu/2\n204 No Content\n\nGET /menu/2\n200 OK\n{"name":"Какао","price":65}\n` |
| asp-ex-009/other-data | PASS | `PUT /menu/9\n404 Not Found\n\nGET /menu/9\n404 Not Found\n` |
| asp-ex-010 | PASS | `POST /tables\n201 Created\nLocation: /tables/2\n{"id":2,"seats":4}\n\nGET /tables\n200 OK\n[{"id":1,"seats":2},{"id":2,"seats":4}]\n` |
| asp-ex-010/other-data | PASS | `POST /tables\n201 Created\nLocation: /tables/2\n{"id":2,"seats":6}\n\nPOST /tables\n201 Created\nLocation: /tables/3\n{"id":3,"seats":1}\n\nGET /tables\n200 OK\n[{"id":1,"seats":2},{"id":2,"seats":6},{"id":3,"seats":1}]\n` |
| asp-ex-011 | PASS | `GET /a\nЗапрос 1: /a\n200 OK\nA\n\nGET /b\nЗапрос 2: /b\n200 OK\nB\n` |
| asp-ex-011/other-data | PASS | `GET /b\nЗапрос 1: /b\n200 OK\nB\n\nGET /c\nЗапрос 2: /c\n404 Not Found\n\nGET /a\nЗапрос 3: /a\n200 OK\nA\n` |
| asp-ex-012 | PASS | `GET /trains\n503 Service Unavailable\nЗакрыто на осмотр\n` |
| asp-ex-012/other-data | PASS | `GET /trains\n200 OK\nСевер, Юг\n\nGET /cars\n404 Not Found\n` |
| asp-ex-013 | PASS | `GET /clock\n200 OK\n06:40\n` |
| asp-ex-013/other-data | PASS | `GET /late\n200 OK\nОпаздываем: сейчас 06:40\n\nGET /clock\n200 OK\n06:40\n` |
| asp-ex-014 | PASS | `GET /total/tea?count=2\n200 OK\n60\n` |
| asp-ex-014/other-data | PASS | `GET /total/cocoa?count=3\n200 OK\n180\n\nGET /total/tea?count=1\n200 OK\n30\n` |
| asp-ex-015 | PASS | `GET /\n200 OK\nГость номер 1\n\nGET /\n200 OK\nГость номер 2\n` |
| asp-ex-015/other-data | PASS | `GET /\n200 OK\nГость номер 1\n\nGET /\n200 OK\nГость номер 2\n\nGET /\n200 OK\nГость номер 3\n\nGET /\n200 OK\nГость номер 4\n` |
| asp-ex-016 | PASS | `GET /hello\n200 OK\nПривет, Мира!\n\nGET /hello\n200 OK\nПривет, Кай!\n` |
| asp-ex-016/other-data | PASS | `GET /hello\n200 OK\nПривет, Иона!\n` |
| asp-ex-017 | PASS | `GET /\n200 OK\nПолярная\n` |
| asp-ex-017/other-data | PASS | `GET /\n200 OK\nМорская\n` |
| asp-ex-018 | PASS | `GET /price/2\n200 OK\n60\n` |
| asp-ex-018/other-data | PASS | `GET /price/3\n200 OK\n135\n` |
| asp-ex-019 | PASS | `POST /doors/5/open\ninfo: Дверь 5 открыта\n204 No Content\n` |
| asp-ex-019/other-data | PASS | `POST /doors/12/open\ninfo: Дверь 12 открыта\n204 No Content\n\nPOST /doors/5/open\ninfo: Дверь 5 открыта\n204 No Content\n` |
| asp-ex-020 | PASS | `POST /pressure/4\ninfo: Давление 4\n200 OK\nok\n\nPOST /pressure/8\nwarn: Давление растёт: 8\n200 OK\nok\n` |
| asp-ex-020/other-data | PASS | `POST /pressure/11\nfail: Давление опасно: 11\n200 OK\nok\n\nPOST /pressure/9\nwarn: Давление растёт: 9\n200 OK\nok\n\nPOST /pressure/6\ninfo: Давление 6\n200 OK\nok\n` |
| asp-ex-021 | PASS | `GET /api/lamps\n200 OK\n40 ламп\n\nGET /api/lamps/3\n200 OK\nЛампа 3\n` |
| asp-ex-021/other-data | PASS | `GET /api/lamps/40\n200 OK\nЛампа 40\n\nGET /lamps\n404 Not Found\n` |
| asp-ex-022 | PASS | `GET /archive/maps\n403 Forbidden\n\nGET /hours\n200 OK\nС девяти\n` |
| asp-ex-022/other-data | PASS | `GET /archive/logs\n200 OK\nЖурналы\n\nGET /archive/maps\n200 OK\nКарты\n` |
| asp-ex-023 | PASS | `GET /crew\n200 OK\n[{"name":"Рен","job":"механик"},{"name":"Сэм","job":"бариста"}]\n` |
| asp-ex-023/other-data | PASS | `GET /crew\n200 OK\n[{"name":"Вера","job":"архивариус журналов"}]\n\nGET /count\n200 OK\n1\n` |
| asp-ex-024 | PASS | `POST /wallets\n200 OK\n{"owner":"Хитрец","balance":0}\n` |
| asp-ex-024/other-data | PASS | `POST /wallets\n200 OK\n{"owner":"Мира","balance":0}\n\nPOST /wallets\n200 OK\n{"owner":"Кай","balance":0}\n` |
| asp-ex-025 | PASS | `POST /bookings\n200 OK\nМира: мест 2\n\nPOST /bookings\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["The Name field is required."],"Seats":["The field Seats must be between 1 and 8."]},"traceId":"request-2"}\n` |
| asp-ex-025/other-data | PASS | `POST /bookings\n200 OK\nКай: мест 8\n\nPOST /bookings\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Seats":["The field Seats must be between 1 and 8."]},"traceId":"request-2"}\n` |
| asp-ex-026 | PASS | `POST /shifts\n200 OK\nСмена 9:00 до 18:00\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"End":["Конец раньше начала"]},"traceId":"request-2"}\n` |
| asp-ex-026/other-data | PASS | `POST /shifts\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"End":["Конец раньше начала"]},"traceId":"request-1"}\n\nPOST /shifts\n200 OK\nСмена 5:00 до 6:00\n` |
| asp-ex-027 | PASS | `GET /board\nfail: InvalidOperationException: Кабель 7 перегрызен\n500 Internal Server Error\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.1","title":"Internal Server Error","status":500,"traceId":"request-1"}\n` |
| asp-ex-027/other-data | PASS | `GET /time\n200 OK\n06:40\n\nGET /lost\n404 Not Found\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}\n` |
| asp-ex-028 | PASS | `POST /cargo/80\n200 OK\nПогружено\n\nPOST /cargo/250\n422 Unprocessable Entity\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc4918#section-11.2","title":"Слишком тяжело","status":422,"detail":"Можно до 100 кг, а пришло 250"}\n` |
| asp-ex-028/other-data | PASS | `POST /cargo/100\n200 OK\nПогружено\n\nPOST /cargo/101\n422 Unprocessable Entity\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc4918#section-11.2","title":"Слишком тяжело","status":422,"detail":"Можно до 100 кг, а пришло 101"}\n` |
| asp-ex-029 | PASS | `GET /trains\n200 OK\n[11,12,13]\n\nGET /trains?page=2\n200 OK\n[14,15,16]\n` |
| asp-ex-029/other-data | PASS | `GET /trains?page=3\n200 OK\n[17]\n\nGET /trains?page=9\n200 OK\n[]\n` |
| asp-ex-030 | PASS | `GET /parts?max=100\n200 OK\n[{"id":1,"name":"Болт","price":40},{"id":3,"name":"Гайка","price":40},{"id":4,"name":"Лампа","price":100}]\n` |
| asp-ex-030/other-data | PASS | `GET /parts\n200 OK\n[{"id":1,"name":"Болт","price":40},{"id":3,"name":"Гайка","price":40},{"id":4,"name":"Лампа","price":100},{"id":2,"name":"Насос","price":900}]\n\nGET /parts?max=10\n200 OK\n[]\n` |
| asp-ex-031 | PASS | `GET /people/Кай/Волков\n200 OK\n{"name":"Кай Волков","first":"Кай","last":"Волков"}\n` |
| asp-ex-031/other-data | PASS | `GET /people/Мира/Орлова\n200 OK\n{"name":"Мира Орлова","first":"Мира","last":"Орлова"}\n` |
| asp-ex-032 | PASS | `GET /v1/price/4\n200 OK\n{"price":45}\n\nGET /v2/price/4\n200 OK\n{"amount":4550,"currency":"RUB"}\n` |
| asp-ex-032/other-data | PASS | `GET /v1/price/9\n200 OK\n{"price":95}\n\nGET /v2/price/9\n200 OK\n{"amount":9550,"currency":"RUB"}\n\nGET /price/9\n404 Not Found\n` |
| asp-ex-033 | PASS | `GET /pumps\n200 OK\n3 насоса\n\nGET /pumps/2\n200 OK\nНасос 2\n` |
| asp-ex-033/other-data | PASS | `GET /pumps/11\n200 OK\nНасос 11\n\nGET /pumps/big\n404 Not Found\n` |
| asp-ex-034 | PASS | `POST /visits\n200 OK\nВизит 1\n\nPOST /visits\n200 OK\nВизит 2\n` |
| asp-ex-034/other-data | PASS | `POST /visits\n200 OK\nВизит 1\n\nPOST /visits\n200 OK\nВизит 2\n\nPOST /visits\n200 OK\nВизит 3\n` |
| asp-ex-035 | PASS | `GET /reports/1\n200 OK\nНасос гудит\n\nGET /reports/7\n404 Not Found\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}\n` |
| asp-ex-035/other-data | PASS | `GET /reports/2\n200 OK\nТихо\n\nGET /reports/0\n404 Not Found\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}\n` |
| asp-ex-036 | PASS | `POST /shifts\n200 OK\nВера: 8 ч\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["Нужно имя"],"Hours":["От 1 до 12 часов"]},"traceId":"request-2"}\n` |
| asp-ex-036/other-data | PASS | `POST /shifts\n400 Bad Request\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["Нужно имя"]},"traceId":"request-1"}\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Hours":["От 1 до 12 часов"]},"traceId":"request-2"}\n` |
| asp-ex-037 | PASS | `GET /trains\n200 OK\nX-Served-By: North\nСевер, Юг\n` |
| asp-ex-037/other-data | PASS | `GET /trains/help\n200 OK\nСпроси /trains\n\nGET /trains\n200 OK\nX-Served-By: North\nСевер, Юг\n` |
| asp-ex-038 | PASS | `GET /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-1"}\n\nPOST /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-2"}\n` |
| asp-ex-038/other-data | PASS | `GET /archive\n200 OK\nКарты\n` |
| asp-ex-039 | PASS | `GET /archive\n401 Unauthorized\nWWW-Authenticate: Bearer\n\nGET /\n200 OK\nОткрыто\n` |
| asp-ex-039/other-data | PASS | `POST /login?name=Иона\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /archive\n200 OK\nКарты\n\nGET /archive\n401 Unauthorized\nWWW-Authenticate: Bearer\n` |
| asp-ex-040 | PASS | `POST /login?name=Мира\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nPOST /notes?text=проверить насос&author=Кай\n200 OK\nМира: проверить насос\n` |
| asp-ex-040/other-data | PASS | `POST /notes?text=привет&author=Мира\n401 Unauthorized\nWWW-Authenticate: Bearer\n\nPOST /login?name=Сэм\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nPOST /notes?text=купить какао&author=Мира\n200 OK\nСэм: купить какао\n` |
| asp-ex-041 | PASS | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n` |
| asp-ex-041/other-data | PASS | `POST /login\n204 No Content\n\nPOST /login\n401 Unauthorized\n` |
| asp-ex-042 | PASS | `POST /login?name=kai\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nPOST /logout\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; samesite=lax; httponly\n\nGET /me\n401 Unauthorized\nLocation: http://localhost/Account/Login?ReturnUrl=%2Fme\n` |
| asp-ex-042/other-data | PASS | `POST /login?name=mira\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nGET /me\n200 OK\n{"name":"mira"}\n\nPOST /logout\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; samesite=lax; httponly\n\nGET /me\n401 Unauthorized\nLocation: http://localhost/Account/Login?ReturnUrl=%2Fme\n` |
| asp-ex-043 | PASS | `GET /read?token=e30.eyJzdWIiOiJ2ZXJhIn0.x\n200 OK\n{"sub":"vera"}\n` |
| asp-ex-043/other-data | PASS | `GET /read?token=e30.eyJzdWIiOiJrYWkiLCJyb2xlIjoiY29vayJ9.y\n200 OK\n{"sub":"kai","role":"cook"}\n` |
| asp-ex-044 | PASS | `GET /enter?pass=kai:900\n200 OK\nkai\n\nGET /enter?pass=kai:800\n401 Unauthorized\n` |
| asp-ex-044/other-data | PASS | `GET /enter?pass=mira:900\n401 Unauthorized\n\nGET /enter?pass=mira:901\n200 OK\nmira\n` |
| asp-ex-045 | PASS | `POST /login?role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /safe\n403 Forbidden\n` |
| asp-ex-045/other-data | PASS | `POST /login?role=chief\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /safe\n200 OK\nМонеты\n\nPOST /login?role=cashier\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /safe\n200 OK\nМонеты\n` |
| asp-ex-046 | PASS | `POST /login?name=kai\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /letters/1\n404 Not Found\n` |
| asp-ex-046/other-data | PASS | `POST /login?name=iona\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /letters/1\n200 OK\nВерни лоцию\n\nGET /letters/9\n404 Not Found\n` |
| asp-ex-047 | PASS | `GET /menu\n200 OK\nAccess-Control-Allow-Origin: https://app.horizon.example\nЧай, какао\n` |
| asp-ex-047/other-data | PASS | `GET /menu\n200 OK\nЧай, какао\n\nGET /menu\n200 OK\nЧай, какао\n` |
| asp-ex-048 | PASS | `OPTIONS /lamps/3\n204 No Content\nAccess-Control-Allow-Origin: https://horizon.example\nAccess-Control-Allow-Methods: PUT\n\nPUT /lamps/3\n200 OK\nAccess-Control-Allow-Origin: https://horizon.example\nЛампа 3 горит\n` |
| asp-ex-048/other-data | PASS | `PUT /lamps/3\n200 OK\nAccess-Control-Allow-Origin: https://test.example\nЛампа 3 горит\n\nPUT /lamps/3\n200 OK\nЛампа 3 горит\n` |
| asp-ex-049 | PASS | `GET /routes/3\nсчитаю 3\n200 OK\nМаршрут 3: 36 минут\n\nGET /routes/3\n200 OK\nМаршрут 3: 36 минут\n` |
| asp-ex-049/other-data | PASS | `GET /routes/3\nсчитаю 3\n200 OK\nМаршрут 3: 36 минут\n\nGET /routes/4\nсчитаю 4\n200 OK\nМаршрут 4: 48 минут\n\nGET /routes/3\n200 OK\nМаршрут 3: 36 минут\n` |
| asp-ex-050 | PASS | `GET /menu\n200 OK\ntea\n\nPOST /menu/cocoa\n204 No Content\n\nGET /menu\n200 OK\ntea, cocoa\n` |
| asp-ex-050/other-data | PASS | `POST /menu/soup\n204 No Content\n\nGET /menu\n200 OK\ntea, soup\n\nPOST /menu/pie\n204 No Content\n\nGET /menu\n200 OK\ntea, soup, pie\n` |
| asp-ex-051 | PASS | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n429 Too Many Requests\n` |
| asp-ex-051/other-data | PASS | `POST /login\n401 Unauthorized\n\nGET /\n200 OK\nСтанция\n\nGET /\n200 OK\nСтанция\n\nGET /\n200 OK\nСтанция\n\nGET /\n200 OK\nСтанция\n` |
| asp-ex-052 | PASS | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\nRetry-After: 60\nЛифт понял, жди\n` |
| asp-ex-052/other-data | PASS | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\nRetry-After: 60\nЛифт понял, жди\n\nPOST /lift\n429 Too Many Requests\nRetry-After: 60\nЛифт понял, жди\n` |
| asp-ex-053 | PASS | `POST /prints/map\n202 Accepted\nLocation: /prints\n\nGET /prints\n200 OK\n["map напечатан"]\n` |
| asp-ex-053/other-data | PASS | `POST /prints/menu\n202 Accepted\nLocation: /prints\n\nPOST /prints/ticket\n202 Accepted\nLocation: /prints\n\nGET /prints\n200 OK\n["menu напечатан","ticket напечатан"]\n` |
| asp-ex-054 | PASS | `POST /letters/bad\nwarn: Пропущено: bad\n202 Accepted\n\nPOST /letters/hello\ninfo: Отправлено: hello\n202 Accepted\n` |
| asp-ex-054/other-data | PASS | `POST /letters/one\ninfo: Отправлено: one\n202 Accepted\n\nPOST /letters/bad\nwarn: Пропущено: bad\n202 Accepted\n\nPOST /letters/two\ninfo: Отправлено: two\n202 Accepted\n` |
| asp-ex-055 | PASS | `GET /weather\n200 OK\nПогоды нет, зато есть какао\n` |
| asp-ex-055/other-data | PASS | `GET /weather\n200 OK\nясно\n` |
| asp-ex-056 | PASS | `GET /way/port/north\n200 OK\nкарта для http://maps.example/routes/port/north\n` |
| asp-ex-056/other-data | PASS | `GET /way/cafe/depot\n200 OK\nкарта для http://maps.example/routes/cafe/depot\n\nGET /way/depot/cafe\n200 OK\nкарта для http://maps.example/routes/depot/cafe\n` |
| asp-ex-057 | PASS | `POST /found/зонт\n204 No Content\n\nGET /found\n200 OK\n[{"id":1,"name":"зонт"}]\n` |
| asp-ex-057/other-data | PASS | `POST /found/шарф\n204 No Content\n\nPOST /found/варежка\n204 No Content\n\nGET /found\n200 OK\n[{"id":1,"name":"шарф"},{"id":2,"name":"варежка"}]\n` |
| asp-ex-058 | PASS | `POST /trains\n201 Created\nLocation: /trains/1\n{"id":1,"name":"Синица","seats":60}\n` |
| asp-ex-058/other-data | PASS | `POST /trains\n201 Created\nLocation: /trains/1\n{"id":1,"name":"Сова","seats":24}\n\nPOST /trains\n201 Created\nLocation: /trains/2\n{"id":2,"name":"Чайка","seats":80}\n` |
| asp-ex-059 | PASS | `GET /tickets?max=100\n200 OK\n["Порт","Маяк"]\n` |
| asp-ex-059/other-data | PASS | `GET /tickets?max=300\n200 OK\n["Порт","Маяк","Горы"]\n\nGET /tickets?max=10\n200 OK\n[]\n` |
| asp-ex-060 | PASS | `GET /trains?city=Порт\n200 OK\n["Синица","Сова"]\n\nGET /trains?city=Порт&minSeats=50\n200 OK\n["Синица"]\n\nGET /trains\n200 OK\n["Синица","Сова","Чайка"]\n` |
| asp-ex-060/other-data | PASS | `GET /trains?minSeats=50\n200 OK\n["Синица","Чайка"]\n\nGET /trains?city=Маяк\n200 OK\n["Чайка"]\n` |
| asp-ex-061 | PASS | `DELETE /menu/2\n204 No Content\n\nGET /menu\n200 OK\n["какао"]\n` |
| asp-ex-061/other-data | PASS | `DELETE /menu/1\n204 No Content\n\nDELETE /menu/1\n404 Not Found\n\nGET /menu\n200 OK\n["вчерашний суп"]\n` |
| asp-ex-062 | PASS | `POST /sale/10\n200 OK\n2\n\nGET /menu\n200 OK\n["какао: 30","суп: 72","пирог: 90"]\n` |
| asp-ex-062/other-data | PASS | `POST /sale/50\n200 OK\n2\n\nPOST /sale/50\n200 OK\n0\n\nGET /menu\n200 OK\n["какао: 30","суп: 40","пирог: 50"]\n` |
| asp-ex-063 | PASS | `GET /trains/1\n200 OK\n{"name":"Синица","seats":[40,20]}\n` |
| asp-ex-063/other-data | PASS | `GET /trains/2\n200 OK\n{"name":"Сова","seats":[12]}\n\nGET /trains/3\n404 Not Found\n` |
| asp-ex-064 | PASS | `POST /lines/1/stops\n201 Created\nLocation: /stops/1\n\nGET /lines\n200 OK\n[{"name":"Красная","stops":["Порт"]},{"name":"Синяя","stops":[]}]\n` |
| asp-ex-064/other-data | PASS | `POST /lines/2/stops\n201 Created\nLocation: /stops/1\n\nPOST /lines/7/stops\n404 Not Found\n\nGET /lines\n200 OK\n[{"name":"Красная","stops":[]},{"name":"Синяя","stops":["Маяк"]}]\n` |
| asp-ex-065 | PASS | `GET /board\nЗапросов к базе: 1\n200 OK\n["Синица: 2","Сова: 1"]\n` |
| asp-ex-065/other-data | PASS | `GET /board\nЗапросов к базе: 1\n200 OK\n["Синица: 2","Чайка: 0"]\n` |
| asp-ex-066 | PASS | `GET /names?ids=1&ids=3\n200 OK\n{"1":"Зоя","3":"Лада"}\n` |
| asp-ex-066/other-data | PASS | `GET /names?ids=2\n200 OK\n{"2":"Тимур"}\n\nGET /names?ids=3&ids=99\n200 OK\n{"3":"Лада"}\n` |
| asp-ex-067 | PASS | `POST /tickets/7A\n204 No Content\n\nPOST /tickets/7A\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Место занято"\n` |
| asp-ex-067/other-data | PASS | `POST /tickets/1B\n204 No Content\n\nPOST /tickets/2B\n204 No Content\n\nPOST /tickets/1B\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Место занято"\n` |
| asp-ex-068 | PASS | `POST /trains/Синица/Repair\n204 No Content\n\nGET /raw\n200 OK\n["Синица: Repair"]\n` |
| asp-ex-068/other-data | PASS | `POST /trains/Сова/Ready\n204 No Content\n\nPOST /trains/Чайка/Repair\n204 No Content\n\nGET /raw\n200 OK\n["Сова: Ready","Чайка: Repair"]\n` |
| asp-ex-069 | PASS | `POST /migrate\n200 OK\n["20270110090000_CreateParts"]\n` |
| asp-ex-069/other-data | PASS | `POST /migrate\n200 OK\n["20270110090000_CreateParts"]\n\nPOST /migrate\n200 OK\n["20270110090000_CreateParts"]\n\nGET /parts\n200 OK\n0\n` |
| asp-ex-070 | PASS | `POST /to/UniqueName\n204 No Content\n\nGET /indexes\n200 OK\n["IX_Trains_Name, уникальный: 1"]\n` |
| asp-ex-070/other-data | PASS | `POST /to/UniqueName\n204 No Content\n\nPOST /to/CreateTrains\n204 No Content\n\nGET /indexes\n200 OK\n[]\n` |
| asp-ex-071 | PASS | `POST /cups/take\n204 No Content\n\nPOST /cups/take\n409 Conflict\n"Кружек нет"\n\nGET /cups\n200 OK\n0\n` |
| asp-ex-071/other-data | PASS | `POST /cups/take\n204 No Content\n\nPOST /cups/take\n204 No Content\n\nPOST /cups/take\n409 Conflict\n"Кружек нет"\n\nGET /cups\n200 OK\n0\n` |
| asp-ex-072 | PASS | `POST /pour?from=1&to=2&amount=20\n409 Conflict\n"Столько не нальёшь"\n\nGET /flasks\n200 OK\n[8,1]\n` |
| asp-ex-072/other-data | PASS | `POST /pour?from=1&to=2&amount=5\n204 No Content\n\nPOST /pour?from=1&to=2&amount=5\n409 Conflict\n"Столько не нальёшь"\n\nGET /flasks\n200 OK\n[3,6]\n` |
| asp-ex-073 | PASS | `GET /desk?age=12\n200 OK\nКасса: 40\n\nGET /app?age=12\n200 OK\nПриложение: 40\n` |
| asp-ex-073/other-data | PASS | `GET /desk?age=40\n200 OK\nКасса: 80\n\nGET /app?age=15\n200 OK\nПриложение: 40\n\nGET /app?age=16\n200 OK\nПриложение: 80\n` |
| asp-ex-074 | PASS | `POST /trips/1/book\n204 No Content\n\nPOST /trips/1/book\n409 Conflict\n"Мест нет"\n` |
| asp-ex-074/other-data | PASS | `POST /trips/7/book\n404 Not Found\n\nPOST /trips/2/book\n204 No Content\n` |
| asp-ex-901 | PASS | `GET /north\n200 OK\nСевер: путь 2\n\nGET /south\n200 OK\nЮг: путь 5\n` |
| asp-ex-901/other-data | PASS | `GET /south\n200 OK\nЮг: путь 5\n\nGET /west\n404 Not Found\n` |
| asp-ex-902 | PASS | `GET /doors/5\n200 OK\nСлужебная дверь 5\n\nGET /doors/north\n200 OK\nЗал: north\n` |
| asp-ex-902/other-data | PASS | `GET /doors/12\n200 OK\nСлужебная дверь 12\n\nGET /doors/a-1\n404 Not Found\n` |
| asp-ex-903 | PASS | `POST /messages/4\n200 OK\n[4] Маяк: туман\n` |
| asp-ex-903/other-data | PASS | `POST /messages/9\n200 OK\n[9] Порт: лёд сошёл\n\nPOST /messages/9\n400 Bad Request\n` |
| asp-ex-904 | PASS | `POST /cards\n201 Created\nLocation: /cards/3\n{"id":3,"name":"Кай"}\n\nPOST /cards\n409 Conflict\n` |
| asp-ex-904/other-data | PASS | `POST /cards\n400 Bad Request\n"Нужно имя"\n\nPOST /cards\n201 Created\nLocation: /cards/4\n{"id":4,"name":"Вера"}\n` |
| asp-ex-905 | PASS | `POST /menu\n201 Created\nLocation: /menu/soup\n{"name":"soup","price":45}\n\nGET /menu\n200 OK\n[{"name":"tea","price":30},{"name":"soup","price":45},{"name":"cocoa","price":60}]\n` |
| asp-ex-905/other-data | PASS | `POST /menu\n409 Conflict\n\nDELETE /menu/tea\n204 No Content\n\nDELETE /menu/tea\n404 Not Found\n\nGET /menu\n200 OK\n[{"name":"cocoa","price":60}]\n` |
| asp-ex-906 | PASS | `GET /depot\nвход\nвыход: 200\n200 OK\nПроходи\n\nGET /depot\nвход\nвыход: 401\n401 Unauthorized\n` |
| asp-ex-906/other-data | PASS | `GET /roof\nвход\nвыход: 404\n404 Not Found\n\nGET /roof\nвход\nвыход: 401\n401 Unauthorized\n` |
| asp-ex-907 | PASS | `GET /weather\n200 OK\nСпутник: ясно\n` |
| asp-ex-907/other-data | PASS | `GET /board\n200 OK\nТабло. Спутник: ясно\n\nGET /weather\n200 OK\nСпутник: ясно\n` |
| asp-ex-908 | PASS | `GET /visit\n200 OK\nчайник 1, чашка 1 1, салфетки 1 2\n\nGET /visit\n200 OK\nчайник 1, чашка 2 2, салфетки 3 4\n` |
| asp-ex-908/other-data | PASS | `GET /visit\n200 OK\nчайник 1, чашка 1 1, салфетки 1 2\n\nGET /visit\n200 OK\nчайник 1, чашка 2 2, салфетки 3 4\n\nGET /visit\n200 OK\nчайник 1, чашка 3 3, салфетки 5 6\n` |
| asp-ex-909 | PASS | `GET /load/70\n200 OK\nДержим 70 из 80\n\nGET /load/95\n400 Bad Request\n"Перегрузка: 95 из 80"\n` |
| asp-ex-909/other-data | PASS | `GET /load/70\n400 Bad Request\n"Перегрузка: 70 из 60"\n\nGET /load/60\n200 OK\nДержим 60 из 60\n` |
| asp-ex-910 | PASS | `GET /ok\n200 OK\nok\n\nGET /busy\nfail: GET /busy: 503\n503 Service Unavailable\n` |
| asp-ex-910/other-data | PASS | `GET /lost\nwarn: GET /lost: 404\n404 Not Found\n\nGET /ok\n200 OK\nok\n` |
| asp-ex-911 | PASS | `GET /shelves/12\n200 OK\nПолка 12\n\nGET /shelves/13\n404 Not Found\n` |
| asp-ex-911/other-data | PASS | `GET /shelves/1/books\n200 OK\nКниг на полке 1: 10\n\nGET /shelves/0/books\n404 Not Found\n` |
| asp-ex-912 | PASS | `GET /public\n200 OK\n[{"name":"kai","deck":3},{"name":"iona","deck":1}]\n\nGET /service/iona\n200 OK\n{"name":"iona","phone":"555-02"}\n` |
| asp-ex-912/other-data | PASS | `GET /service/kai\n200 OK\n{"name":"kai","phone":"555-01"}\n\nGET /service/umbrella\n404 Not Found\n` |
| asp-ex-913 | PASS | `POST /requests\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Count":["The field Count must be between 1 and 50."]},"traceId":"request-1"}\n\nPOST /requests\n200 OK\nВыдано: 2\n` |
| asp-ex-913/other-data | PASS | `POST /requests\n409 Conflict\n"Есть только 5"\n\nPOST /requests\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Part":["The field Part must be a string or array type with a minimum length of '3'."],"Count":["The field Count must be between 1 and 50."]},"traceId":"request-2"}\n` |
| asp-ex-914 | PASS | `GET /tickets/9\n404 Not Found\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Не нашли","status":404,"traceId":"request-1"}\n\nGET /tickets/1\n200 OK\nОкно, вагон 3\n` |
| asp-ex-914/other-data | PASS | `GET /print\nfail: IOException: Нет бумаги\n500 Internal Server Error\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.1","title":"Internal Server Error","status":500,"traceId":"request-1"}\n\nGET /tickets/2\n404 Not Found\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Не нашли","status":404,"traceId":"request-2"}\n` |
| asp-ex-915 | PASS | `GET /books?search=суп\n200 OK\n{"items":["Большой суп","Суп за час"],"total":3}\n\nGET /books?search=суп&page=2\n200 OK\n{"items":["Суп на неделю"],"total":3}\n` |
| asp-ex-915/other-data | PASS | `GET /books?size=100\n200 OK\n{"items":["Большой суп","Лоция","Маяки","Рельсы","Сигналы"],"total":7}\n\nGET /books?search=чай\n200 OK\n{"items":[],"total":0}\n` |
| asp-ex-916 | PASS | `GET /v1/exit\n200 OK\nX-Sunset: 2027-06-01\nВыход\n\nGET /v2/exit\n200 OK\nК поездам\n` |
| asp-ex-916/other-data | PASS | `GET /v1/trains\n200 OK\nX-Sunset: 2027-06-01\nПоезда\n\nGET /v2/exit\n200 OK\nК поездам\n` |
| asp-ex-917 | PASS | `POST /lights/hall/on\n204 No Content\n\nGET /lights/hall\n200 OK\nhall: горит\n` |
| asp-ex-917/other-data | PASS | `POST /lights/cafe/on\n204 No Content\n\nPOST /lights/cafe/off\n204 No Content\n\nGET /lights/cafe\n200 OK\ncafe: темно\n\nGET /lights/roof\n200 OK\nroof: темно\n` |
| asp-ex-918 | PASS | `POST /reports\n201 Created\nLocation: http://localhost/reports/5\n{"id":5,"text":"Срочно"}\n\nGET /reports/5\n200 OK\n{"id":5,"text":"Срочно"}\n` |
| asp-ex-918/other-data | PASS | `POST /reports\n409 Conflict\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.10","title":"Conflict","status":409,"traceId":"request-1"}\n\nGET /reports/1\n200 OK\n{"id":1,"text":"Насос гудит"}\n` |
| asp-ex-919 | PASS | `GET /forecast/port\nстарт 1\nфиниш 1\n200 OK\nport: ясно\n` |
| asp-ex-919/other-data | PASS | `GET /forecast/north\nстарт 1\nфиниш 1\n200 OK\nnorth: ясно\n\nGET /forecast/fog\nстарт 2\nфиниш 2 с ошибкой\n500 Internal Server Error\n` |
| asp-ex-920 | PASS | `GET /hello\n200 OK\nПривет\n\nGET /pipes\n401 Unauthorized\nWWW-Authenticate: Bearer\n` |
| asp-ex-920/other-data | PASS | `GET /cookies\n401 Unauthorized\nWWW-Authenticate: Bearer\n\nPOST /login?name=Дельта\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /cookies\n200 OK\nПеченье\n` |
| asp-ex-921 | PASS | `POST /register\n204 No Content\n\nPOST /login\n204 No Content\n\nGET /leak\n200 OK\nОдни каракули\n` |
| asp-ex-921/other-data | PASS | `POST /register\n204 No Content\n\nPOST /register\n409 Conflict\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n` |
| asp-ex-922 | PASS | `GET /enter?pass=chief.o\n401 Unauthorized\n\nPOST /pass/vera\n200 OK\n{"pass":"vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4","signature":"b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4"}\n\nGET /enter?pass=vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4\n200 OK\nПроходи, vera\n` |
| asp-ex-922/other-data | PASS | `POST /pass/kai\n200 OK\n{"pass":"kai.0ApCxhVHmCuWR5IUF15bisSynR9euCFV9AnXE2CpKfY","signature":"0ApCxhVHmCuWR5IUF15bisSynR9euCFV9AnXE2CpKfY"}\n\nGET /enter?pass=chief.0ApCxhVHmCuWR5IUF15bisSynR9euCFV9AnXE2CpKfY\n401 Unauthorized\n\nGET /enter?pass=kai.0ApCxhVHmCuWR5IUF15bisSynR9euCFV9AnXE2CpKfY\n200 OK\nПроходи, kai\n` |
| asp-ex-923 | PASS | `POST /login?name=kai&role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nDELETE /requests/1\n404 Not Found\n\nDELETE /requests/2\n204 No Content\n` |
| asp-ex-923/other-data | PASS | `POST /login?name=mira&role=chief\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nDELETE /requests/1\n204 No Content\n\nDELETE /requests/1\n404 Not Found\n` |
| asp-ex-924 | PASS | `GET /weather\n200 OK\nAccess-Control-Allow-Origin: *\nясно\n\nDELETE /alarms/1\n204 No Content\n` |
| asp-ex-924/other-data | PASS | `DELETE /alarms/1\n204 No Content\nAccess-Control-Allow-Origin: https://horizon.example\n` |
| asp-ex-925 | PASS | `GET /board?lang=ru\n200 OK\nru: сварено 1\n\nGET /board?lang=ru\n200 OK\nru: сварено 1\n` |
| asp-ex-925/other-data | PASS | `GET /board?lang=ru\n200 OK\nru: сварено 1\n\nGET /board?lang=en\n200 OK\nen: сварено 2\n\nGET /board?lang=ru\n200 OK\nru: сварено 1\n\nGET /board?lang=en\n200 OK\nen: сварено 2\n` |
| asp-ex-926 | PASS | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\n\nPOST /lift\n200 OK\nЕду\n` |
| asp-ex-926/other-data | PASS | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n200 OK\nЕду\n\nPOST /lift\n200 OK\nЕду\n` |
| asp-ex-927 | PASS | `POST /repairs/kettle\n202 Accepted\nLocation: /repairs/kettle\n\nGET /repairs/kettle\n200 OK\nготово\n` |
| asp-ex-927/other-data | PASS | `GET /repairs/lamp\n404 Not Found\n\nPOST /repairs/lamp\n202 Accepted\nLocation: /repairs/lamp\n\nGET /repairs/lamp\n200 OK\nготово\n` |
| asp-ex-928 | PASS | `GET /weather\nwarn: Попытка 1 не удалась\nwarn: Попытка 2 не удалась\n200 OK\nясно\n` |
| asp-ex-928/other-data | PASS | `GET /weather\nwarn: Попытка 1 не удалась\nwarn: Попытка 2 не удалась\nwarn: Попытка 3 не удалась\n200 OK\nСпутник занят, вчера было ясно\n` |
| asp-ex-929 | PASS | `POST /parts\n201 Created\nLocation: /parts/1\n{"id":1,"name":"болт","count":40}\n\nGET /parts/1\n200 OK\n{"id":1,"name":"болт","count":40}\n\nGET /parts/2\n404 Not Found\n` |
| asp-ex-929/other-data | PASS | `POST /parts\n201 Created\nLocation: /parts/1\n{"id":1,"name":"фара","count":2}\n\nPOST /parts\n201 Created\nLocation: /parts/2\n{"id":2,"name":"гудок","count":1}\n\nGET /parts/2\n200 OK\n{"id":2,"name":"гудок","count":1}\n` |
| asp-ex-930 | PASS | `GET /cards?day=вторник&page=1\n200 OK\n{"total":3,"items":[{"title":"Маяк","pages":9},{"title":"Билет","pages":2}]}\n` |
| asp-ex-930/other-data | PASS | `GET /cards?day=вторник&page=2\n200 OK\n{"total":3,"items":[{"title":"Туман","pages":3}]}\n\nGET /cards?day=среда&page=1\n200 OK\n{"total":1,"items":[{"title":"Гудок","pages":1}]}\n` |
| asp-ex-931 | PASS | `PATCH /menu/1\n200 OK\n{"id":1,"name":"какао","price":35}\n\nGET /menu\n200 OK\n[{"id":1,"name":"какао","price":35},{"id":2,"name":"суп","price":70}]\n` |
| asp-ex-931/other-data | PASS | `PATCH /menu/2\n200 OK\n{"id":2,"name":"суп дня","price":70}\n\nPATCH /menu/5\n404 Not Found\n\nGET /menu\n200 OK\n[{"id":1,"name":"какао","price":30},{"id":2,"name":"суп дня","price":70}]\n` |
| asp-ex-932 | PASS | `GET /board\n200 OK\n[{"name":"Красная","count":1,"first":"Порт"},{"name":"Синяя","count":2,"first":"Депо"},{"name":"Старая","count":0,"first":null}]\n` |
| asp-ex-932/other-data | PASS | `GET /board\n200 OK\n[{"name":"Красная","count":1,"first":"Порт"},{"name":"Новая","count":1,"first":"Маяк"},{"name":"Синяя","count":2,"first":"Депо"}]\n` |
| asp-ex-933 | PASS | `GET /summary\nЗапросов к базе: 1\n200 OK\n[{"name":"Маяк","guests":2,"bags":5},{"name":"Порт","guests":1,"bags":1}]\n` |
| asp-ex-933/other-data | PASS | `GET /summary\nЗапросов к базе: 1\n200 OK\n[{"name":"Горы","guests":3,"bags":7},{"name":"Маяк","guests":2,"bags":5},{"name":"Порт","guests":1,"bags":1}]\n` |
| asp-ex-934 | PASS | `POST /keys/7\n204 No Content\n\nPOST /keys/7\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Такого ключа быть не может"\n\nGET /keys\n200 OK\n[7]\n` |
| asp-ex-934/other-data | PASS | `POST /keys/0\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Такого ключа быть не может"\n\nPOST /keys/3\n204 No Content\n\nGET /keys\n200 OK\n[3]\n` |
| asp-ex-935 | PASS | `POST /migrate\n204 No Content\n\nGET /floors\n200 OK\n[{"id":1,"name":"Депо","height":3},{"id":2,"name":"Чердак","height":2}]\n` |
| asp-ex-935/other-data | PASS | `POST /migrate\n204 No Content\n\nGET /floors\n200 OK\n[{"id":1,"name":"Подвал","height":3},{"id":2,"name":"Чердак","height":2},{"id":3,"name":"Кухня","height":3}]\n` |
| asp-ex-936 | PASS | `PUT /seats/1\n200 OK\n{"id":1,"owner":"Марк","version":2}\n\nPUT /seats/1\n409 Conflict\n"Место уже занял Марк"\n` |
| asp-ex-936/other-data | PASS | `PUT /seats/2\n200 OK\n{"id":2,"owner":"Зоя","version":2}\n\nPUT /seats/2\n200 OK\n{"id":2,"owner":"Лада","version":3}\n\nPUT /seats/2\n409 Conflict\n"Место уже занял Лада"\n` |
| asp-ex-937 | PASS | `POST /tickets/1/refund\n200 OK\n100\n\nPOST /tickets/2/refund\n200 OK\n50\n\nGET /tickets\n200 OK\n[3,4]\n` |
| asp-ex-937/other-data | PASS | `POST /tickets/3/refund\n200 OK\n80\n\nPOST /tickets/4/refund\n200 OK\n0\n\nPOST /tickets/9/refund\n404 Not Found\n\nGET /tickets\n200 OK\n[1,2,4]\n` |
| bk-ex-001 | PASS | `262800000\n` |
| bk-ex-001/other-data | PASS | `1576800000\n` |
| bk-ex-001/other-data-2 | PASS | `21024000000\n` |
| bk-ex-001/other-data-3 | PASS | `8760\n` |
| bk-ex-002 | PASS | `сообщение в Telegram, страница состояния, проверка раз в минуту, тёмная тема\n` |
| bk-ex-002/other-data | PASS | `сообщение в Telegram, страница состояния, тёмная тема\n` |
| bk-ex-002/other-data-2 | PASS | `сообщение в Telegram, тёмная тема\n` |
| bk-ex-002/other-data-3 | PASS | `сообщение в Telegram, страница состояния, проверка раз в минуту, тёмная тема, карта мира\n` |
| bk-ex-003 | PASS | `True\n` |
| bk-ex-003/other-data | PASS | `False\n` |
| bk-ex-003/other-data-2 | PASS | `True\n` |
| bk-ex-003/other-data-3 | PASS | `False\n` |
| bk-ex-004 | PASS | `Core > Beacon > Tests\n` |
| bk-ex-004/other-data | PASS | `круг\n` |
| bk-ex-004/other-data-2 | PASS | `Shared > Core > Beacon > Tests\n` |
| bk-ex-005 | PASS | `подождать\n` |
| bk-ex-005/other-data | PASS | `перезапустить\n` |
| bk-ex-005/other-data-2 | PASS | `слать запросы\n` |
| bk-ex-005/other-data-3 | PASS | `перезапустить\n` |
| bk-ex-006 | PASS | `80\n` |
| bk-ex-006/other-data | PASS | `Debug\n` |
| bk-ex-006/other-data-2 | PASS | `не задано\n` |
| bk-ex-006/other-data-3 | PASS | `Маяк\n` |
| bk-ex-007 | PASS | `https://station.example\n` |
| bk-ex-007/other-data | PASS | `http://a.example/Board\n` |
| bk-ex-007/other-data-2 | PASS | `нет\n` |
| bk-ex-007/other-data-3 | PASS | `нет\n` |
| bk-ex-008 | PASS | `True\n` |
| bk-ex-008/other-data | PASS | `False\n` |
| bk-ex-008/other-data-2 | PASS | `True\n` |
| bk-ex-008/other-data-3 | PASS | `True\n` |
| bk-ex-009 | PASS | `утром\n` |
| bk-ex-009/other-data | PASS | `сейчас\n` |
| bk-ex-009/other-data-2 | PASS | `утром\n` |
| bk-ex-009/other-data-3 | PASS | `сейчас\n` |
| bk-ex-010 | PASS | `new paid sent\n` |
| bk-ex-010/other-data | PASS | `new ! paid cancelled\n` |
| bk-ex-010/other-data-2 | PASS | `new paid sent !\n` |
| bk-ex-010/other-data-3 | PASS | `new cancelled !\n` |
| bk-ex-011 | PASS | `1-6 8-10\n` |
| bk-ex-011/other-data | PASS | `1-9\n` |
| bk-ex-011/other-data-2 | PASS | `1-3 5-6\n` |
| bk-ex-011/other-data-3 | PASS | `1-2 7-8\n` |
| bk-ex-012 | PASS | `осторожно\n` |
| bk-ex-012/other-data | PASS | `смело\n` |
| bk-ex-012/other-data-2 | PASS | `стоп\n` |
| bk-ex-012/other-data-3 | PASS | `смело\n` |
| bk-ex-013 | PASS | `next_check_at\n` |
| bk-ex-013/other-data | PASS | `id\n` |
| bk-ex-013/other-data-2 | PASS | `expected_text\n` |
| bk-ex-014 | PASS | `2_Checks, 3_Teams\n` |
| bk-ex-014/other-data | PASS | `\n` |
| bk-ex-014/other-data-2 | PASS | `1_Sites, 2_Checks, 3_Teams\n` |
| bk-ex-014/other-data-3 | PASS | `база новее кода\n` |
| bk-ex-015 | PASS | `2 5 9 next=9\n` |
| bk-ex-015/other-data | PASS | `11 14 20 next=нет\n` |
| bk-ex-015/other-data-2 | PASS | `9 11 next=11\n` |
| bk-ex-015/other-data-3 | PASS | ` next=нет\n` |
| bk-ex-016 | PASS | `200: Табло, ревизия 2\n409: Табло, ревизия 2\n` |
| bk-ex-016/other-data | PASS | `200: Табло, ревизия 2\n200: Часы, ревизия 3\n` |
| bk-ex-016/other-data-2 | PASS | `409: Старое, ревизия 1\n200: Вовремя, ревизия 2\n` |
| bk-ex-017 | PASS | `25.9\n` |
| bk-ex-017/other-data | PASS | `63.2\n` |
| bk-ex-017/other-data-2 | PASS | `5.0\n` |
| bk-ex-018 | PASS | `1\n` |
| bk-ex-018/other-data | PASS | `2\n` |
| bk-ex-018/other-data-2 | PASS | `1\n` |
| bk-ex-018/other-data-3 | PASS | `2\n` |
| bk-ex-019 | PASS | `в порядке\n` |
| bk-ex-019/other-data | PASS | `сломан сервер\n` |
| bk-ex-019/other-data-2 | PASS | `медленно\n` |
| bk-ex-019/other-data-3 | PASS | `ошибка запроса\n` |
| bk-ex-019/other-data-4 | PASS | `странный код\n` |
| bk-ex-020 | PASS | `не дождались\n` |
| bk-ex-020/other-data | PASS | `закрываемся\n` |
| bk-ex-020/other-data-2 | PASS | `готово\n` |
| bk-ex-021 | PASS | `60\n` |
| bk-ex-021/other-data | PASS | `20\n` |
| bk-ex-021/other-data-2 | PASS | `15\n` |
| bk-ex-022 | PASS | `3\n` |
| bk-ex-022/other-data | PASS | `1\n` |
| bk-ex-022/other-data-2 | PASS | `2\n` |
| bk-ex-023 | PASS | `первый: 3,1\nвторой: 2\n` |
| bk-ex-023/other-data | PASS | `первый: 3,1\nвторой: 2,1\n` |
| bk-ex-023/other-data-2 | PASS | `первый: 3,1\nвторой: \n` |
| bk-ex-024 | PASS | `150\n` |
| bk-ex-024/other-data | PASS | `300\n` |
| bk-ex-024/other-data-2 | PASS | `3\n` |
| bk-ex-025 | PASS | `2-7\n` |
| bk-ex-025/other-data | PASS | `нет\n` |
| bk-ex-025/other-data-2 | PASS | `1-…\n` |
| bk-ex-025/other-data-3 | PASS | `0-3\n` |
| bk-ex-026 | PASS | `51\n` |
| bk-ex-026/other-data | PASS | `1\n` |
| bk-ex-026/other-data-2 | PASS | `4\n` |
| bk-ex-027 | PASS | `280\n` |
| bk-ex-027/other-data | PASS | `250\n` |
| bk-ex-027/other-data-2 | PASS | `0\n` |
| bk-ex-028 | PASS | `1\nвсего кусков: 4\n` |
| bk-ex-028/other-data | PASS | `3\nвсего кусков: 4\n` |
| bk-ex-028/other-data-2 | PASS | `3\nвсего кусков: 4\n` |
| bk-ex-029 | PASS | `1:a 1:b 3:c\n` |
| bk-ex-029/other-data | PASS | `1:a 1:b 3:c 3:d\n` |
| bk-ex-029/other-data-2 | PASS | `ничего\n` |
| bk-ex-029/other-data-3 | PASS | `0:a 0:b\n` |
| bk-ex-030 | PASS | `люди не узнали\n` |
| bk-ex-030/other-data | PASS | `ложная тревога\n` |
| bk-ex-030/other-data-2 | PASS | `всё хорошо\n` |
| bk-ex-030/other-data-3 | PASS | `всё хорошо\n` |
| bk-ex-031 | PASS | `Табло не работает\n` |
| bk-ex-031/other-data | PASS | `Табло снова работает, простой 17 мин\n` |
| bk-ex-031/other-data-2 | PASS | `Касса снова работает, простой 2 ч 5 мин\n` |
| bk-ex-032 | PASS | `принято\nповтор\n` |
| bk-ex-032/other-data | PASS | `чужой\nчужой\n` |
| bk-ex-032/other-data-2 | PASS | `старый\nстарый\n` |
| bk-ex-033 | PASS | `90\n` |
| bk-ex-033/other-data | PASS | `3600\n` |
| bk-ex-033/other-data-2 | PASS | `45\n` |
| bk-ex-033/other-data-3 | PASS | `2430\n` |
| bk-ex-034 | PASS | `tg\n` |
| bk-ex-034/other-data | PASS | `никого\n` |
| bk-ex-034/other-data-2 | PASS | `hook,tg\n` |
| bk-ex-035 | PASS | `нет нет нет нет нет заперто вошёл\n` |
| bk-ex-035/other-data | PASS | `нет вошёл нет\n` |
| bk-ex-035/other-data-2 | PASS | `нет нет нет нет вошёл нет вошёл\n` |
| bk-ex-036 | PASS | `404\n` |
| bk-ex-036/other-data | PASS | `401\n` |
| bk-ex-036/other-data-2 | PASS | `403\n` |
| bk-ex-036/other-data-3 | PASS | `200\n` |
| cs-ex-001 | PASS | `READY\n` |
| cs-ex-002 | PASS | `ONLINE\nSYSTEM OK\n` |
| cs-ex-003 | PASS | `75\n45\n` |
| cs-ex-004 | PASS | `90\n12\n` |
| cs-ex-004/other-data-2 | PASS | `90\n30\n` |
| cs-ex-005 | PASS | `A7\n85\nTrue\n` |
| cs-ex-006 | PASS | `1.5\nFalse\n` |
| cs-ex-007 | PASS | `75\n` |
| cs-ex-007/other-data-2 | PASS | `125\n` |
| cs-ex-008 | PASS | `4\n3\n` |
| cs-ex-008/other-data-2 | PASS | `6\n2\n` |
| cs-ex-009 | PASS | `True\nFalse\n` |
| cs-ex-009/other-data-2 | PASS | `False\nFalse\n` |
| cs-ex-010 | PASS | `False\nTrue\n` |
| cs-ex-010/other-data-2 | PASS | `False\nFalse\n` |
| cs-ex-011 | PASS | `CLOSED\n` |
| cs-ex-011/other-data-2 | PASS | `OPEN\n` |
| cs-ex-012 | PASS | `BOOST\n` |
| cs-ex-012/other-data-2 | PASS | `ECO\n` |
| cs-ex-012/other-data-3 | PASS | `NORMAL\n` |
| cs-ex-012/other-data-4 | PASS | `BOOST\n` |
| cs-ex-013 | PASS | `Robot R2: 64% charged\n` |
| cs-ex-013/other-data-2 | PASS | `Robot R2: 7% charged\n` |
| cs-ex-014 | PASS | `DELTA (5)\n` |
| cs-ex-014/other-data-2 | PASS | `ROVER (5)\n` |
| cs-ex-015 | PASS | `5\n4\n3\n2\n1\nLAUNCH\n` |
| cs-ex-016 | PASS | `1 OK\n2 OK\n3 CHECK\n4 OK\n5 OK\n6 CHECK\n7 OK\n8 OK\n9 CHECK\n10 OK\n11 OK\n12 CHECK\n` |
| cs-ex-017 | PASS | `70\n40\n10\n` |
| cs-ex-017/other-data-2 | PASS | `30\n0\n` |
| cs-ex-018 | PASS | `10\n` |
| cs-ex-018/other-data-2 | PASS | `7\n` |
| cs-ex-019 | PASS | `145\n4\n` |
| cs-ex-019/other-data-2 | PASS | `140\n1\n` |
| cs-ex-020 | PASS | `Day 4: -3\n` |
| cs-ex-020/other-data-2 | PASS | `Day 1: -4\n` |
| cs-ex-021 | PASS | `70\n35\n45\n` |
| cs-ex-022 | PASS | `90\n100\n0\n` |
| cs-ex-022/other-data-2 | PASS | `25\n100\n0\n` |
| cs-ex-023 | PASS | `3\nB2\nC3\nD4\n` |
| cs-ex-023/other-data-2 | PASS | `5\nD4\nB2\nE5\nF6\nD4\n` |
| cs-ex-024 | PASS | `3\n80\n60\n95\n` |
| cs-ex-024/other-data-2 | PASS | `1\n100\n` |
| cs-ex-025 | PASS | `35\n0\n` |
| cs-ex-025/other-data-2 | PASS | `35\n12\n` |
| cs-ex-026 | PASS | `SOS: 3\n` |
| cs-ex-026/other-data-2 | PASS | `ACK: 2\n` |
| cs-ex-027 | PASS | `A7 has 80\nB2 has 35\n` |
| cs-ex-028 | PASS | `20\n0\n` |
| cs-ex-028/other-data-2 | PASS | `40\n0\n` |
| cs-ex-029 | PASS | `3\n` |
| cs-ex-030 | PASS | `100\n0\n60\n` |
| cs-ex-030/other-data-2 | PASS | `100\n0\n100\n` |
| cs-ex-031 | PASS | `A7: 80\n` |
| cs-ex-031/other-data-2 | PASS | `B2: 35\n` |
| cs-ex-032 | PASS | `A7: 40\nB2: 100\n` |
| cs-ex-032/other-data-2 | PASS | `D4: 15\nC3: 100\n` |
| cs-ex-033 | PASS | `21 C\n45 %\n` |
| cs-ex-034 | PASS | `50\n` |
| cs-ex-035 | PASS | `Sum: 75\nDamaged: 1\n` |
| cs-ex-035/other-data-2 | PASS | `Sum: 15\nDamaged: 2\n` |
| cs-ex-036 | PASS | `10\nBlock 2 is damaged\n30\n` |
| cs-ex-036/other-data-2 | PASS | `10\nBlock 2 is damaged\n30\n40\n` |
| cs-ex-037 | PASS | `60\n80\n95\n` |
| cs-ex-037/other-data-2 | PASS | `50\n70\n` |
| cs-ex-038 | PASS | `ANTENNA\nBOLT\nGEAR\n` |
| cs-ex-038/other-data-2 | PASS | `MOTOR\nWIRE\n` |
| cs-ex-039 | PASS | `True\nFalse\nFalse\n2\n` |
| cs-ex-039/other-data-2 | PASS | `True\nTrue\nFalse\n1\n` |
| cs-ex-040 | PASS | `True\nFalse\nTrue\nFalse\nEnergy: 10\nBolts: 2\n` |
| cs-ex-040/other-data-2 | PASS | `True\nFalse\nTrue\nTrue\nEnergy: 40\nBolts: 1\n` |
| cs-ex-040/other-data-3 | PASS | `False\nFalse\nFalse\nFalse\nEnergy: 10\nBolts: 5\n` |
| cs-ex-041 | PASS | `OK\nOK\nNO\nbolt: 3\n` |
| cs-ex-041/other-data-2 | PASS | `NO\nOK\nOK\nbolt: 0\n` |
| cs-ex-042 | PASS | `OK\nBAD AMOUNT\nBAD COMMAND\nBAD AMOUNT\nBAD COMMAND\nOK\nbolt: 3\n` |
| cs-ex-042/other-data-2 | PASS | `OK\nBAD AMOUNT\nBAD COMMAND\nBAD AMOUNT\nBAD COMMAND\nNO\nBAD AMOUNT\nBAD COMMAND\nOK\nbolt: 0\n` |
| cs-ex-043 | PASS | `LOW STOCK\ngear: 4\nwire: 2\n` |
| cs-ex-043/other-data-2 | PASS | `LOW STOCK\nbolt: 4\ngear: 4\n` |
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
| cs-ex-074 | PASS | `Смена: ночь\nСобытие: шлюз проверен\nПередать: список пропусков\n` |
| cs-ex-074/other-data | PASS | `Смена: вечер\nСобытие: шлюз проверен\nПередать: список пропусков\n` |
| cs-ex-075 | PASS | `SOS\n... --- ...\n` |
| cs-ex-075/other-data | PASS | `A\n.-\n` |
| cs-ex-076 | PASS | `22\n` |
| cs-ex-076/other-data | PASS | `12\n` |
| cs-ex-077 | PASS | `False\n` |
| cs-ex-077/other-data | PASS | `True\n` |
| cs-ex-078 | PASS | `13550\n` |
| cs-ex-078/other-data | PASS | `14050\n` |
| cs-ex-079 | PASS | `True\n` |
| cs-ex-079/other-data | PASS | `False\n` |
| cs-ex-080 | PASS | `Active\n` |
| cs-ex-080/other-data | PASS | `Expired\n` |
| cs-ex-081 | PASS | `Return it\n` |
| cs-ex-081/other-data | PASS | `On time\n` |
| cs-ex-082 | PASS | `###\n###\n` |
| cs-ex-082/other-data | PASS | `##\n##\n` |
| cs-ex-083 | PASS | `Packages: 3\nTotal: 18\n` |
| cs-ex-083/other-data | PASS | `Packages: 2\nTotal: 14\n` |
| cs-ex-084 | PASS | `101\n` |
| cs-ex-084/other-data | PASS | `001\n` |
| cs-ex-085 | PASS | `1\n` |
| cs-ex-085/other-data | PASS | `0\n` |
| cs-ex-086 | PASS | `3\n` |
| cs-ex-086/other-data | PASS | `2\n` |
| cs-ex-087 | PASS | `2\n` |
| cs-ex-087/other-data | PASS | `3\n` |
| cs-ex-088 | PASS | `bolts\n` |
| cs-ex-088/other-data | PASS | `gaskets\n` |
| cs-ex-089 | PASS | `Matches: 2\n` |
| cs-ex-089/other-data | PASS | `Matches: 1\n` |
| cs-ex-090 | PASS | `3\n` |
| cs-ex-090/other-data | PASS | `2\n` |
| cs-ex-091 | PASS | `-2\n` |
| cs-ex-091/other-data | PASS | `-5\n` |
| cs-ex-092 | PASS | `3 6 9\n` |
| cs-ex-092/other-data | PASS | `1 6 10\n` |
| cs-ex-093 | PASS | `New\n` |
| cs-ex-093/other-data | PASS | `Old\n` |
| cs-ex-094 | PASS | `2020\n2024\n` |
| cs-ex-094/other-data | PASS | `2020\n2022\n2024\n` |
| cs-ex-095 | PASS | `Harbor\n` |
| cs-ex-095/other-data | PASS | `North\n` |
| cs-ex-096 | PASS | `Clean: 2\nSum: 19\n` |
| cs-ex-096/other-data | PASS | `Clean: 2\nSum: 7\n` |
| cs-ex-097 | PASS | `First: 45\nLast: 230\n` |
| cs-ex-097/other-data | PASS | `First: 15\nLast: 300\n` |
| cs-ex-098 | PASS | `2\n` |
| cs-ex-098/other-data | PASS | `1\n` |
| cs-ex-099 | PASS | `Enough\n` |
| cs-ex-099/other-data | PASS | `Recharge\n` |
| cs-ex-100 | PASS | `Warmer\n` |
| cs-ex-100/other-data | PASS | `Cooling\n` |
| cs-ex-101 | PASS | `2,1\n` |
| cs-ex-101/other-data | PASS | `4,1\n` |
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
| dp-ex-021/other-data | PASS | `sensor/7: таймаут 1000, повторов 1\n` |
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
| dp-ex-033 | PASS | `ответ на alpha\nклиент увидел ошибку\nget alpha \| ok \| get  \| ошибка\n` |
| dp-ex-033/other-data | PASS | `клиент увидел ошибку\nget  \| ошибка\n` |
| dp-ex-033/other-data-2 | PASS | `ответ на a\nответ на b\nget a \| ok \| get b \| ok\n` |
| dp-ex-034 | PASS | `данные док\nданные шлюз\nданные док\nданные шлюз\nобращений к источнику: 3\n` |
| dp-ex-034/other-data | PASS | `данные док\nданные шлюз\nданные док\nданные шлюз\nобращений к источнику: 4\n` |
| dp-ex-034/other-data-2 | PASS | `данные док\nданные шлюз\nданные док\nданные шлюз\nобращений к источнику: 2\n` |
| dp-ex-035 | PASS | `R4-14\n` |
| dp-ex-035/other-data | PASS | `R4-14\n` |
| dp-ex-035/other-data-2 | PASS | `R15-21\n` |
| dp-ex-036 | PASS | `+ питание\n+ воздух\n! связь\n- воздух\n- питание\nзапуск отменён\n` |
| dp-ex-036/other-data | PASS | `+ питание\n+ воздух\n+ связь\nстанция работает\n` |
| dp-ex-036/other-data-2 | PASS | `! питание\nзапуск отменён\n` |
| dp-ex-037 | PASS | `деревьев 4, создано видов 2\nTrue\n` |
| dp-ex-037/other-data | PASS | `деревьев 2, создано видов 1\nTrue\n` |
| dp-ex-037/other-data-2 | PASS | `деревьев 3, создано видов 3\nFalse\n` |
| dp-ex-038 | PASS | `жук 70 / жук 100\n` |
| dp-ex-038/other-data | PASS | `жук 0 / жук 100\n` |
| dp-ex-038/other-data-2 | PASS | `краб 10 / краб 40\n` |
| dp-ex-039 | PASS | `в списке: план\nв списке: схема\nзагрузка план\nрисую план\nрисую план\n` |
| dp-ex-039/other-data | PASS | `в списке: план\nв списке: схема\nзагрузка план\nрисую план\nзагрузка схема\nрисую схема\n` |
| dp-ex-039/other-data-2 | PASS | `в списке: план\nв списке: схема\n` |
| dp-ex-040 | PASS | `гость: нельзя, записей 12\nинженер: очищено, записей 0\n` |
| dp-ex-040/other-data | PASS | `гость: нельзя, записей 12\nпилот: нельзя, записей 12\n` |
| dp-ex-040/other-data-2 | PASS | `инженер: очищено, записей 0\n` |
| dp-ex-041 | PASS | `'': пусто\n'код': нет цифры\n'код-77': принят\n` |
| dp-ex-041/other-data | PASS | `'очень-длинный-код-1': длиннее 10\n` |
| dp-ex-041/other-data-2 | PASS | `'a1': принят\n'1': принят\n` |
| dp-ex-042 | PASS | `100: смотритель\n101: инженер\n50000: нужен совет станции\n` |
| dp-ex-042/other-data | PASS | `10000: командир\n0: смотритель\n` |
| dp-ex-042/other-data-2 | PASS | `1001: командир\n` |
| dp-ex-043 | PASS | `(4, 2), в истории 2\n` |
| dp-ex-043/other-data | PASS | `(5, 5), в истории 0\n` |
| dp-ex-043/other-data-2 | PASS | `(9, 9), в истории 3\n` |
| dp-ex-044 | PASS | `+а [а]\n+б [а,б]\n<  [а]\n<  []\n>  [а]\n` |
| dp-ex-044/other-data | PASS | `+а [а]\n<  []\n+б [б]\n>  [б]\n>  [б]\n` |
| dp-ex-044/other-data-2 | PASS | `<  []\n>  []\n+а [а]\n` |
| dp-ex-045 | PASS | `урон 7\n` |
| dp-ex-045/other-data | PASS | `урон 1\n` |
| dp-ex-045/other-data-2 | PASS | `урон 15\n` |
| dp-ex-046 | PASS | `5 + 7 - 2 = 10\n100 +: выражение оборвано\n5 % 2: неизвестный знак %\n: выражение оборвано\n` |
| dp-ex-046/other-data | PASS | `два + 2: ожидалось число\n1 + x: ожидалось число\n` |
| dp-ex-046/other-data-2 | PASS | `8 = 8\n1 - 5 = -4\n` |
| dp-ex-047 | PASS | `док шлюз трап склад \| шагов 4\n` |
| dp-ex-047/other-data | PASS | `док шлюз трап склад ящик \| шагов 5\n` |
| dp-ex-047/other-data-2 | PASS | `док шлюз трап склад ящик \| шагов 5\n` |
| dp-ex-048 | PASS | `[страница 0]\nзапись 0а\nзапись 0б\n` |
| dp-ex-048/other-data | PASS | `[страница 0]\nзапись 0а\nзапись 0б\n[страница 1]\nзапись 1а\n` |
| dp-ex-048/other-data-2 | PASS | `[страница 0]\nзапись 0а\nзапись 0б\n[страница 1]\nзапись 1а\nзапись 1б\n[страница 2]\nзапись 2а\nзапись 2б\n[страница 3]\n` |
| dp-ex-049 | PASS | `пусто: адрес '', отправить: False\nадрес: адрес 'док 7', отправить: True\nдоставка: адрес '', отправить: True\n` |
| dp-ex-049/other-data | PASS | `пусто: адрес '', отправить: False\nадрес: адрес 'док 7', отправить: True\nдоставка: адрес 'док 7', отправить: True\n` |
| dp-ex-049/other-data-2 | PASS | `пусто: адрес '', отправить: False\nадрес: адрес '', отправить: False\nдоставка: адрес '', отправить: True\n` |
| dp-ex-050 | PASS | `дым: шлюз False, лифт False, сирена True\nотбой: шлюз True, лифт True, сирена False\n` |
| dp-ex-050/other-data | PASS | `дым: шлюз False, лифт False, сирена True\nпыль: шлюз False, лифт False, сирена True\n` |
| dp-ex-050/other-data-2 | PASS | `пыль: шлюз True, лифт True, сирена False\n` |
| dp-ex-051 | PASS | `1: обход, связь\n2: обход, связь\n` |
| dp-ex-051/other-data | PASS | `1: обход, связь\n2: обход, связь\n` |
| dp-ex-051/other-data-2 | PASS | `1: одна\n2: одна\n` |
| dp-ex-052 | PASS | `отмена: аб\nотмена: а\nосталось: а\n` |
| dp-ex-052/other-data | PASS | `отмена: аб\nотмена: а\nотмена: пусто\nосталось: пусто\n` |
| dp-ex-052/other-data-2 | PASS | `отмена: аб\nосталось: аб\n` |
| dp-ex-053 | PASS | `счёт 15\nсчёт 40\nрекорд 40\n` |
| dp-ex-053/other-data | PASS | `рекорд 0\n` |
| dp-ex-053/other-data-2 | PASS | `счёт 55\nсчёт 35\nрекорд 55\n` |
| dp-ex-054 | PASS | `окно: 10\nокно видело обновлений: 1, подписчиков: 0\n` |
| dp-ex-054/other-data | PASS | `окно: 10\nокно видело обновлений: 1, подписчиков: 0\n` |
| dp-ex-054/other-data-2 | PASS | `окно: 77\nокно видело обновлений: 1, подписчиков: 0\n` |
| dp-ex-055 | PASS | `New -> Paid\nPaid -> Shipped\nShipped -> Returned\n` |
| dp-ex-055/other-data | PASS | `New -> Cancelled\nCancelled: нельзя pay\nCancelled: нельзя ship\n` |
| dp-ex-055/other-data-2 | PASS | `New: нельзя ship\nNew -> Paid\nPaid -> Cancelled\nCancelled: нельзя return\n` |
| dp-ex-056 | PASS | `1: Locked\n2: Locked\n3: Blocked\n42: Blocked\nсброс: Locked\n42: Opened\n` |
| dp-ex-056/other-data | PASS | `1: Locked\n42: Opened\nx: Locked\n1: Locked\n2: Locked\n42: Opened\n` |
| dp-ex-056/other-data-2 | PASS | `1: Locked\n2: Locked\n3: Blocked\nсброс: Locked\n1: Locked\n2: Locked\n` |
| dp-ex-057 | PASS | `4 кг, Courier: 180\n4 кг, Drone: 150\n9 кг, Courier: 280\n9 кг, Drone: слишком тяжело\n` |
| dp-ex-057/other-data | PASS | `5 кг, Courier: 200\n5 кг, Drone: 150\n` |
| dp-ex-057/other-data-2 | PASS | `0 кг, Courier: 100\n0 кг, Drone: 150\n6 кг, Courier: 220\n6 кг, Drone: слишком тяжело\n` |
| dp-ex-058 | PASS | `2 кг: самовывоз за 0\n10 кг: грузовик за 260\n` |
| dp-ex-058/other-data | PASS | `3 кг: самовывоз за 0\n4 кг: курьер за 180\n` |
| dp-ex-058/other-data-2 | PASS | `30 кг: грузовик за 260\n` |
| dp-ex-059 | PASS | `CsvImport: верных 2, сумма 10\nDashImport: верных 2, сумма 10\n` |
| dp-ex-059/other-data | PASS | `CsvImport: верных 0, сумма 0\nDashImport: верных 2, сумма 10\n` |
| dp-ex-059/other-data-2 | PASS | `CsvImport: верных 2, сумма 10\nDashImport: верных 3, сумма 60\n` |
| dp-ex-060 | PASS | `осматривается\nстреляет\nотдыхает\n--\nосматривается\nрёв!\nтопает\nотдыхает\n--\n` |
| dp-ex-060/other-data | PASS | `осматривается\nрёв!\nтопает\nотдыхает\n--\nосматривается\nрёв!\nтопает\nотдыхает\n--\n` |
| dp-ex-060/other-data-2 | PASS | `осматривается\nстреляет\nотдыхает\n--\n` |
| dp-ex-061 | PASS | `труб 20 м, клапанов 1\n` |
| dp-ex-061/other-data | PASS | `труб 112 м, клапанов 1\n` |
| dp-ex-061/other-data-2 | PASS | `труб 20 м, клапанов 0\n` |
| dp-ex-062 | PASS | `(2 + (3 * 4)) = 14\n` |
| dp-ex-062/other-data | PASS | `(2 + (3 * (1 + 1))) = 8\n` |
| dp-ex-062/other-data-2 | PASS | `((0 * 9) + (3 * 4)) = 12\n` |
| dp-ex-063 | PASS | `5: Доброй ночи\n6: Доброе утро\n12: Добрый день\n18: Доброй ночи\n` |
| dp-ex-063/other-data | PASS | `11: Доброе утро\n17: Добрый день\n` |
| dp-ex-063/other-data-2 | PASS | `0: Доброй ночи\n23: Доброй ночи\n` |
| dp-ex-064 | PASS | `урон 0\nурон 12\nурон 4\n` |
| dp-ex-064/other-data | PASS | `урон 2\nурон 3\nурон 5\n` |
| dp-ex-064/other-data-2 | PASS | `урон 12\nурон 12\n` |
| dp-ex-065 | PASS | `1: добавлен\n2: добавлен\nномер 1 занят\nгруз 2\nTrue False нет\n` |
| dp-ex-065/other-data | PASS | `3: добавлен\nномер 3 занят\nнет\nFalse False нет\n` |
| dp-ex-065/other-data-2 | PASS | `2: добавлен\nгруз 2\nTrue False нет\n` |
| dp-ex-066 | PASS | `заказ 4, срок 2\nзаказ 1, срок 8\nконец списка\n` |
| dp-ex-066/other-data | PASS | `заказ 4, срок 2\nконец списка\n` |
| dp-ex-066/other-data-2 | PASS | `заказ 4, срок 2\nзаказ 1, срок 8\nзаказ 3, срок 10\nзаказ 5, срок 25\nконец списка\n` |
| dp-ex-067 | PASS | `нет такого счёта\nА 100, Б 50, всего 150\n` |
| dp-ex-067/other-data | PASS | `переведено\nА 40, Б 110, всего 150\n` |
| dp-ex-067/other-data-2 | PASS | `переведено\nА 110, Б 40, всего 150\n` |
| dp-ex-068 | PASS | `откат: запись 2\n[а, 1], [б, 2], [в, 3]\n` |
| dp-ex-068/other-data | PASS | `откат: запись 1\n[а, 1], [б, 2], [в, 3]\n` |
| dp-ex-068/other-data-2 | PASS | `сохранено\n[а, 10], [б, 20], [в, 30]\n` |
| dp-ex-069 | PASS | `в витрине: фильтр, лампа\n` |
| dp-ex-069/other-data | PASS | `в витрине: фильтр\n` |
| dp-ex-069/other-data-2 | PASS | `в витрине: фильтр, лампа, кабель\n` |
| dp-ex-070 | PASS | `Ори: допущен\nКай: возраст 18–65, налёт от 10 часов\n` |
| dp-ex-070/other-data | PASS | `Ори: допущен\nКай: допущен\n` |
| dp-ex-070/other-data-2 | PASS | `Ори: возраст 18–65, налёт от 10 часов\nКай: возраст 18–65, налёт от 10 часов\n` |
| dp-ex-071 | PASS | `дым,дождь,груз\nдым,дождь,груз\nосталось: дождь,груз\n` |
| dp-ex-071/other-data | PASS | `дым,дождь,груз\nдым,дождь,груз\nосталось: \n` |
| dp-ex-071/other-data-2 | PASS | `дым\nдым\nосталось: \n` |
| dp-ex-072 | PASS | `Кай 35, Ида 30\nпересчётов: 0\n` |
| dp-ex-072/other-data | PASS | `отклонено: Ида\nКай 35\nпересчётов: 0\n` |
| dp-ex-072/other-data-2 | PASS | `Ида 30, Кай 10\nпересчётов: 0\n` |
| dp-ex-073 | PASS | `ящик: 300\nотказ: нет имени\nотказ: неверный вес\n` |
| dp-ex-073/other-data | PASS | `отказ: слишком тяжело\nотказ: нет имени\nотказ: неверный вес\n` |
| dp-ex-073/other-data-2 | PASS | `ящик: 300\nотказ: неверный вес\nотказ: неверный вес\n` |
| dp-ex-074 | PASS | `оплачено 300\nне число\nмест от 1 до 5\nсписаний: 1\n` |
| dp-ex-074/other-data | PASS | `мест от 1 до 5\nоплачено 500\nсписаний: 1\n` |
| dp-ex-074/other-data-2 | PASS | `мест от 1 до 5\nоплачено 100\nсписаний: 1\n` |
| dp-ex-075 | PASS | `А1: консоль 'готово', веб 201\nА1: консоль 'занято', веб 409\nБ2: консоль 'готово', веб 201\n` |
| dp-ex-075/other-data | PASS | `Б2: консоль 'готово', веб 201\n` |
| dp-ex-075/other-data-2 | PASS | `В3: консоль 'готово', веб 201\nВ3: консоль 'занято', веб 409\nВ3: консоль 'занято', веб 409\n` |
| dp-ex-076 | PASS | `А1 для Ори: True\nА1 для Кай: False\nуведомления: Ори <- отсек А1 ваш\n` |
| dp-ex-076/other-data | PASS | `А1 для Ори: True\nБ2 для Кай: True\nуведомления: Ори <- отсек А1 ваш; Кай <- отсек Б2 ваш\n` |
| dp-ex-076/other-data-2 | PASS | `А1 для Лу: True\nА1 для Кай: False\nуведомления: Лу <- отсек А1 ваш\n` |
| dp-ex-077 | PASS | `экипаж 3, топливо 80\nэкипаж 3, топливо 0\n` |
| dp-ex-077/other-data | PASS | `экипаж 3, топливо 80\nэкипаж 3, топливо 60\n` |
| dp-ex-077/other-data-2 | PASS | `экипаж 3, топливо 100\nэкипаж 3, топливо 0\n` |
| dp-ex-078 | PASS | `t=20: норма\np=700: норма\nt=21: норма\np=760: тревога\n` |
| dp-ex-078/other-data | PASS | `t=20: норма\nt=90: тревога\n` |
| dp-ex-078/other-data-2 | PASS | `p=700: норма\np=703: норма\n` |
| dp-ex-079 | PASS | `Добрый день, Ори\nзависимостей в конструкторе: 2\n` |
| dp-ex-079/other-data | PASS | `Добрый вечер, Ори\nзависимостей в конструкторе: 2\n` |
| dp-ex-079/other-data-2 | PASS | `Добрый день, Кай\nзависимостей в конструкторе: 2\n` |
| dp-ex-080 | PASS | `!тревога: дым\n!тревога: вода\n` |
| dp-ex-080/other-data | PASS | `!тревога: пыль\n!тревога: вода\n` |
| dp-ex-080/other-data-2 | PASS | `#тревога: дым\n#тревога: вода\n` |
| dp-ex-081 | PASS | `100 -> 120\n55 -> 66\nфабрики нет\n` |
| dp-ex-081/other-data | PASS | `0 -> 0\n9 -> 10\nфабрики нет\n` |
| dp-ex-081/other-data-2 | PASS | `1000 -> 1200\nфабрики нет\n` |
| dp-ex-082 | PASS | `город: 60\nпорт: 50\nсувенир: 55\nлуна: 60\n` |
| dp-ex-082/other-data | PASS | `сувенир: 55\n` |
| dp-ex-082/other-data-2 | PASS | `город: 240\nпорт: 200\nсувенир: 205\nлуна: 240\n` |
| dp-ex-083 | PASS | `1 км, ночь False: 30\n1 км, ночь True: 45\n5 км, ночь True: 52\n9 км, ночь True: 94\nчасти: 63 и 94\n` |
| dp-ex-083/other-data | PASS | `0 км, ночь True: 45\n4 км, ночь True: 45\nчасти: 63 и 94\n` |
| dp-ex-083/other-data-2 | PASS | `100 км, ночь False: 700\nчасти: 63 и 94\n` |
| dp-ex-084 | PASS | `совпадают\n160\n` |
| dp-ex-084/other-data | PASS | `совпадают\n160\n` |
| dp-ex-084/other-data-2 | PASS | `совпадают\n200\n` |
| dp-ex-085 | PASS | `зелёный жёлтый красный зелёный \nпуть 7\n` |
| dp-ex-085/other-data | PASS | `зелёный жёлтый \nпуть 7\n` |
| dp-ex-085/other-data-2 | PASS | `зелёный жёлтый красный зелёный \nпуть 4\n` |
| dp-ex-086 | PASS | `23C: 23, до десятков 20\n-5C: -5, до десятков -10\n` |
| dp-ex-086/other-data | PASS | `0C: 0, до десятков 0\n-10C: -10, до десятков -10\n` |
| dp-ex-086/other-data-2 | PASS | `99C: 99, до десятков 90\n` |
| dp-ex-087 | PASS | `панель: сбой\nспутник: сбой\nрадио: ок\n` |
| dp-ex-087/other-data | PASS | `панель: сбой\nВНИМАНИЕ: не доставлено\n` |
| dp-ex-087/other-data-2 | PASS | `панель: сбой\nспутник: сбой\nрадио: сбой\nВНИМАНИЕ: не доставлено\n` |
| dp-ex-088 | PASS | `'': ArgumentException\nобращений: 1\n'дым': доставлено\nобращений: 4\n` |
| dp-ex-088/other-data | PASS | `'': ArgumentException\nобращений: 1\n'дым': InvalidOperationException\nобращений: 2\n` |
| dp-ex-088/other-data-2 | PASS | `'': ArgumentException\nобращений: 1\n'дым': InvalidOperationException\nобращений: 4\n` |
| dp-ex-089 | PASS | `pay: True, Paid, возврат 0\ncancel: True, Cancelled, возврат 300\ncancel: False, Cancelled, возврат 300\n` |
| dp-ex-089/other-data | PASS | `ship: False, New, возврат 0\npay: True, Paid, возврат 0\nship: True, Shipped, возврат 0\ncancel: False, Shipped, возврат 0\n` |
| dp-ex-089/other-data-2 | PASS | `cancel: True, Cancelled, возврат 0\npay: False, Cancelled, возврат 0\n` |
| dp-ex-090 | PASS | `New: 1, 10\nPaid: 2, 150\nShipped: 0, 0\nCancelled: 1, 70\nвсего: 3, 160\n` |
| dp-ex-090/other-data | PASS | `New: 1, 10\nPaid: 1, 100\nShipped: 1, 50\nCancelled: 1, 70\nвсего: 3, 160\n` |
| dp-ex-090/other-data-2 | PASS | `New: 1, 10\nPaid: 1, 50\nShipped: 0, 0\nCancelled: 2, 170\nвсего: 2, 60\n` |
| fs-ex-006 | PASS | `GET /api/flowers\n200 OK\nAccess-Control-Allow-Origin: https://garden.example\n["мята"]\n\nOPTIONS /api/flowers/мята\n204 No Content\nAccess-Control-Allow-Origin: https://garden.example\nAccess-Control-Allow-Methods: GET,DELETE\n` |
| fs-ex-006/other-data | PASS | `GET /api/flowers\n200 OK\n["мята"]\n\nDELETE /api/flowers/мята\n204 No Content\nAccess-Control-Allow-Origin: https://garden.example\n` |
| fs-ex-008 | PASS | `GET /api/tunnels/1\n200 OK\n{"id":1,"state":"flooded","guard":"Марк"}\n\nGET /api/tunnels/2\n200 OK\n{"id":2,"state":"open"}\n` |
| fs-ex-008/other-data | PASS | `GET /api/tunnels/3\n200 OK\n{"id":3,"state":"digging"}\n` |
| fs-ex-012 | PASS | `POST /api/parcels\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"weight":["Вес от 1 до 50 кг"],"city":["Укажи город"]}}\n\nPOST /api/parcels\n201 Created\nLocation: /api/parcels/1\n{"weight":5,"city":"Маяк"}\n` |
| fs-ex-012/other-data | PASS | `POST /api/parcels\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"weight":["Вес от 1 до 50 кг"]}}\n\nPOST /api/parcels\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"city":["Укажи город"]}}\n` |
| fs-ex-016 | PASS | `GET /api/schedule\n200 OK\nETag: "3"\n{"version":3,"trains":["Порт","Маяк"]}\n\nGET /api/schedule\n304 Not Modified\nETag: "3"\n` |
| fs-ex-016/other-data | PASS | `POST /api/schedule\n204 No Content\n\nGET /api/schedule\n200 OK\nETag: "4"\n{"version":4,"trains":["Порт","Маяк"]}\n\nGET /api/schedule\n304 Not Modified\nETag: "4"\n` |
| fs-ex-020 | PASS | `GET /api/log\n200 OK\n{"items":[{"id":8,"text":"чайка вернулась"},{"id":7,"text":"тишина"}],"next":7}\n\nGET /api/log?before=7\n200 OK\n{"items":[{"id":4,"text":"шторм"},{"id":2,"text":"чайка"}],"next":2}\n` |
| fs-ex-020/other-data | PASS | `GET /api/log?before=2\n200 OK\n{"items":[{"id":1,"text":"туман"}],"next":null}\n\nPOST /api/log\n200 OK\n\nGET /api/log?before=7\n200 OK\n{"items":[{"id":4,"text":"шторм"},{"id":2,"text":"чайка"}],"next":2}\n\nGET /api/log\n200 OK\n{"items":[{"id":9,"text":"ветер вклеил новую"},{"id":8,"text":"чайка вернулась"}],"next":8}\n` |
| fs-ex-022 | PASS | `GET /api/cabinet\n401 Unauthorized\n\nPOST /api/login/ren\n200 OK\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nGET /api/cabinet\n200 OK\nКабинет: ren\n\nGET /api/safe\n403 Forbidden\n` |
| fs-ex-022/other-data | PASS | `GET /api/safe\n401 Unauthorized\n\nPOST /api/login/vera\n200 OK\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nGET /api/safe\n200 OK\nСейф открыт\n` |
| fs-ex-024 | PASS | `POST /api/raw\n200 OK\n{"bytes":10}\n\nPOST /api/raw\n415 Unsupported Media Type\n` |
| fs-ex-024/other-data | PASS | `POST /api/raw\n413 Payload Too Large\n\nPOST /api/raw\n200 OK\n{"bytes":14}\n` |
| fs-ex-026 | PASS | `GET /api/live\n200 OK\nContent-Type: text/event-stream\nid: 1\ndata: поезд вышел\n\nid: 2\ndata: поезд в тоннеле\n\nid: 3\ndata: поезд поёт\n\nid: 4\ndata: поезд приехал\n\n\n` |
| fs-ex-026/other-data | PASS | `GET /api/live\n200 OK\nContent-Type: text/event-stream\nid: 3\ndata: поезд поёт\n\nid: 4\ndata: поезд приехал\n\n\n\nGET /api/live\n200 OK\nContent-Type: text/event-stream\n` |
| fs-ex-028 | PASS | `POST /api/parcels\n201 Created\nLocation: /api/parcels/1\n{"id":1,"city":"Порт"}\n\nPOST /api/parcels\n200 OK\n{"id":1,"city":"Порт"}\n` |
| fs-ex-028/other-data | PASS | `POST /api/parcels\n201 Created\nLocation: /api/parcels/1\n{"id":1,"city":"Порт"}\n\nPOST /api/parcels\n201 Created\nLocation: /api/parcels/2\n{"id":2,"city":"Порт"}\n\nPOST /api/parcels\n400 Bad Request\n` |
| fs-ex-030 | PASS | `GET /\n200 OK\nContent-Type: text/html\n<div id=root></div>\n\nGET /trains/7\n200 OK\nContent-Type: text/html\n<div id=root></div>\n\nGET /api/health\n200 OK\nжив\n` |
| fs-ex-030/other-data | PASS | `GET /api/helth\n404 Not Found\n\nPOST /api/health/deep\n404 Not Found\n\nGET /about\n200 OK\nContent-Type: text/html\n<div id=root></div>\n` |
| fs-ex-903 | PASS | `GET /api/news\n200 OK\nAccess-Control-Allow-Origin: https://board.example\n["Письма целы"]\n\nPOST /api/letters\n200 OK\n\nPOST /api/letters\n200 OK\nAccess-Control-Allow-Origin: https://city.example\n` |
| fs-ex-903/other-data | PASS | `GET /api/news\n200 OK\nAccess-Control-Allow-Origin: https://city.example\n["Письма целы"]\n\nGET /api/news\n200 OK\n["Письма целы"]\n` |
| gm-ex-001 | PASS | `-1\n` |
| gm-ex-001/other-data | PASS | `1\n` |
| gm-ex-001/other-data-2 | PASS | `0\n` |
| gm-ex-002 | PASS | `-1\n` |
| gm-ex-002/other-data | PASS | `10\n` |
| gm-ex-002/other-data-2 | PASS | `-8\n` |
| gm-ex-003 | PASS | `0.75\n` |
| gm-ex-003/other-data | PASS | `0.25\n` |
| gm-ex-003/other-data-2 | PASS | `1\n` |
| gm-ex-004 | PASS | `144\n` |
| gm-ex-004/other-data | PASS | `75\n` |
| gm-ex-004/other-data-2 | PASS | `84\n` |
| gm-ex-005 | PASS | `.#.#\n#.#.\n.#.#\n#.#.\n` |
| gm-ex-005/other-data | PASS | `.#.\n#.#\n.#.\n` |
| gm-ex-006 | PASS | `2\n` |
| gm-ex-006/other-data | PASS | `-1\n` |
| gm-ex-006/other-data-2 | PASS | `-2\n` |
| gm-ex-007 | PASS | `100\n` |
| gm-ex-007/other-data | PASS | `0\n` |
| gm-ex-007/other-data-2 | PASS | `75\n` |
| gm-ex-008 | PASS | `0.5\n` |
| gm-ex-008/other-data | PASS | `1\n` |
| gm-ex-008/other-data-2 | PASS | `0\n` |
| gm-ex-008/other-data-3 | PASS | `0.25\n` |
| gm-ex-009 | PASS | `True\n` |
| gm-ex-009/other-data | PASS | `False\n` |
| gm-ex-009/other-data-2 | PASS | `False\n` |
| gm-ex-010 | PASS | `10:05\n` |
| gm-ex-010/other-data | PASS | `0:00\n` |
| gm-ex-010/other-data-2 | PASS | `1:59\n` |
| gm-ex-011 | PASS | `5.0\n` |
| gm-ex-011/other-data | PASS | `9.5\n` |
| gm-ex-011/other-data-2 | PASS | `5.0\n` |
| gm-ex-012 | PASS | `True\n` |
| gm-ex-012/other-data | PASS | `False\n` |
| gm-ex-012/other-data-2 | PASS | `False\n` |
| gm-ex-012/other-data-3 | PASS | `True\n` |
| gm-ex-013 | PASS | `2 1\n` |
| gm-ex-013/other-data | PASS | `-5 0\n` |
| gm-ex-013/other-data-2 | PASS | `-3 2\n` |
| gm-ex-014 | PASS | `-1 -1\n` |
| gm-ex-014/other-data | PASS | `2 0\n` |
| gm-ex-014/other-data-2 | PASS | `8 2\n` |
| gm-ex-015 | PASS | `7.07 7.07\n` |
| gm-ex-015/other-data | PASS | `-6.00 8.00\n` |
| gm-ex-015/other-data-2 | PASS | `0.00 -10.00\n` |
| gm-ex-016 | PASS | `0.30 0.40\n` |
| gm-ex-016/other-data | PASS | `0.71 0.71\n` |
| gm-ex-016/other-data-2 | PASS | `0.00 0.00\n` |
| gm-ex-017 | PASS | `10\n` |
| gm-ex-017/other-data | PASS | `3\n` |
| gm-ex-017/other-data-2 | PASS | `1\n` |
| gm-ex-018 | PASS | `3\n` |
| gm-ex-018/other-data | PASS | `2\n` |
| gm-ex-018/other-data-2 | PASS | `0\n` |
| gm-ex-019 | PASS | `2\n` |
| gm-ex-019/other-data | PASS | `5\n` |
| gm-ex-019/other-data-2 | PASS | `1\n` |
| gm-ex-020 | PASS | `9.502\n` |
| gm-ex-020/other-data | PASS | `9.502\n` |
| gm-ex-020/other-data-2 | PASS | `6.321\n` |
| gm-ex-021 | PASS | `0.50 0.87\n` |
| gm-ex-021/other-data | PASS | `-0.71 0.71\n` |
| gm-ex-021/other-data-2 | PASS | `0.87 -0.50\n` |
| gm-ex-022 | PASS | `12.0 20.0\n9.0 21.7\n9.0 18.3\n` |
| gm-ex-022/other-data | PASS | `12.0 20.0\n11.0 21.7\n9.0 21.7\n8.0 20.0\n9.0 18.3\n11.0 18.3\n` |
| gm-ex-022/other-data-2 | PASS | `12.0 20.0\n10.6 21.9\n8.4 21.2\n8.4 18.8\n10.6 18.1\n` |
| gm-ex-023 | PASS | `45\n` |
| gm-ex-023/other-data | PASS | `135\n` |
| gm-ex-023/other-data-2 | PASS | `90\n` |
| gm-ex-024 | PASS | `2\n` |
| gm-ex-024/other-data | PASS | `7\n` |
| gm-ex-024/other-data-2 | PASS | `4\n` |
| gm-ex-024/other-data-3 | PASS | `0\n` |
| gm-ex-025 | PASS | `-1 3\n` |
| gm-ex-025/other-data | PASS | `-1 0\n` |
| gm-ex-025/other-data-2 | PASS | `-1 -2\n` |
| gm-ex-026 | PASS | `5.00 7.00\n` |
| gm-ex-026/other-data | PASS | `3.00 5.00\n` |
| gm-ex-026/other-data-2 | PASS | `6.41 3.59\n` |
| gm-ex-027 | PASS | `20\n` |
| gm-ex-027/other-data | PASS | `10\n` |
| gm-ex-027/other-data-2 | PASS | `10\n` |
| gm-ex-028 | PASS | `50.0\n` |
| gm-ex-028/other-data | PASS | `0.0\n` |
| gm-ex-028/other-data-2 | PASS | `30.0\n` |
| gm-ex-029 | PASS | `направо\n` |
| gm-ex-029/other-data | PASS | `налево\n` |
| gm-ex-029/other-data-2 | PASS | `прямо\n` |
| gm-ex-030 | PASS | `True\n` |
| gm-ex-030/other-data | PASS | `False\n` |
| gm-ex-030/other-data-2 | PASS | `True\n` |
| gm-ex-030/other-data-3 | PASS | `False\n` |
| gm-ex-031 | PASS | `Монета взята\n` |
| gm-ex-031/other-data | PASS | `Далеко\n` |
| gm-ex-031/other-data-2 | PASS | `Монета взята\n` |
| gm-ex-032 | PASS | `False\n` |
| gm-ex-032/other-data | PASS | `True\n` |
| gm-ex-032/other-data-2 | PASS | `False\n` |
| gm-ex-032/other-data-3 | PASS | `True\n` |
| gm-ex-033 | PASS | `4.0 6.0\n` |
| gm-ex-033/other-data | PASS | `1.0 2.0\n` |
| gm-ex-033/other-data-2 | PASS | `7.0 10.0\n` |
| gm-ex-034 | PASS | `False\n` |
| gm-ex-034/other-data | PASS | `True\n` |
| gm-ex-034/other-data-2 | PASS | `False\n` |
| gm-ex-035 | PASS | `3 4\n` |
| gm-ex-035/other-data | PASS | `3 4\n` |
| gm-ex-035/other-data-2 | PASS | `3 -4\n` |
| gm-ex-036 | PASS | `3 0\n` |
| gm-ex-036/other-data | PASS | `3 4\n` |
| gm-ex-036/other-data-2 | PASS | `0 0\n` |
| gm-ex-037 | PASS | `6.32\n` |
| gm-ex-037/other-data | PASS | `3.16\n` |
| gm-ex-037/other-data-2 | PASS | `0.00\n` |
| gm-ex-038 | PASS | `7\n` |
| gm-ex-038/other-data | PASS | `-4\n` |
| gm-ex-038/other-data-2 | PASS | `7\n` |
| gm-ex-039 | PASS | `5\n` |
| gm-ex-039/other-data | PASS | `0\n` |
| gm-ex-039/other-data-2 | PASS | `3.25\n` |
| gm-ex-040 | PASS | `13.34\n` |
| gm-ex-040/other-data | PASS | `10.00\n` |
| gm-ex-040/other-data-2 | PASS | `12.81\n` |
| gm-ex-041 | PASS | `11\n` |
| gm-ex-041/other-data | PASS | `1\n` |
| gm-ex-041/other-data-2 | PASS | `6\n` |
| gm-ex-042 | PASS | `щука\n` |
| gm-ex-042/other-data | PASS | `карась\n` |
| gm-ex-042/other-data-2 | PASS | `сапог\n` |
| gm-ex-043 | PASS | `5.0\n` |
| gm-ex-043/other-data | PASS | `0.0\n` |
| gm-ex-043/other-data-2 | PASS | `10.0\n` |
| gm-ex-044 | PASS | `1.00\n` |
| gm-ex-044/other-data | PASS | `0.80\n` |
| gm-ex-044/other-data-2 | PASS | `0.00\n` |
| gm-ex-045 | PASS | `5.00 3.00\n` |
| gm-ex-045/other-data | PASS | `3.00 1.00\n` |
| gm-ex-045/other-data-2 | PASS | `7.00 1.00\n` |
| gm-ex-046 | PASS | `3 0\n` |
| gm-ex-046/other-data | PASS | `0 0\n` |
| gm-ex-046/other-data-2 | PASS | `0 2\n` |
| gm-ex-047 | PASS | `0.0 1.0 -2.0\n` |
| gm-ex-047/other-data | PASS | `-2.0 1.0 0.0\n` |
| gm-ex-047/other-data-2 | PASS | `1.7 1.0 -1.0\n` |
| gm-ex-048 | PASS | `-0.9 0.5 0.0\n` |
| gm-ex-048/other-data | PASS | `0.0 -1.0 0.0\n` |
| gm-ex-048/other-data-2 | PASS | `-1.0 0.0 0.0\n` |
| gm-ex-901 | PASS | `Направо 7\nДверь здесь\n` |
| gm-ex-901/other-data | PASS | `Налево 3\nДверь здесь\n` |
| gm-ex-902 | PASS | `120\n` |
| gm-ex-902/other-data | PASS | `20\n` |
| gm-ex-902/other-data-2 | PASS | `8\n` |
| gm-ex-903 | PASS | `ряд 4, место 3\nряд 0, место 6\n` |
| gm-ex-903/other-data | PASS | `Такой ячейки нет\nряд 4, место 6\n` |
| gm-ex-903/other-data-2 | PASS | `Такой ячейки нет\nряд 1, место 0\n` |
| gm-ex-904 | PASS | `60\n` |
| gm-ex-904/other-data | PASS | `80\n` |
| gm-ex-904/other-data-2 | PASS | `40\n` |
| gm-ex-904/other-data-3 | PASS | `150\n` |
| gm-ex-905 | PASS | `Сошлось\n` |
| gm-ex-905/other-data | PASS | `Не хватает 0.50\n` |
| gm-ex-905/other-data-2 | PASS | `Лишнее 0.50\n` |
| gm-ex-906 | PASS | `Прямо 5.0, по улицам 7\n` |
| gm-ex-906/other-data | PASS | `Прямо 10.0, по улицам 14\n` |
| gm-ex-906/other-data-2 | PASS | `Мы на месте\n` |
| gm-ex-907 | PASS | `-3 6\n` |
| gm-ex-907/other-data | PASS | `8 7\n` |
| gm-ex-907/other-data-2 | PASS | `5 5\n` |
| gm-ex-908 | PASS | `1.60 1.80\n` |
| gm-ex-908/other-data | PASS | `1.00 1.00\n` |
| gm-ex-908/other-data-2 | PASS | `1.00 0.90\n` |
| gm-ex-909 | PASS | `7\n` |
| gm-ex-909/other-data | PASS | `3\n` |
| gm-ex-909/other-data-2 | PASS | `5\n` |
| gm-ex-910 | PASS | `1.56\n` |
| gm-ex-910/other-data | PASS | `10.00\n` |
| gm-ex-910/other-data-2 | PASS | `6.00\n` |
| gm-ex-910/other-data-3 | PASS | `2.00\n` |
| gm-ex-911 | PASS | `Высота 1.0, двери открыть\n` |
| gm-ex-911/other-data | PASS | `Высота 41.0, двери закрыты\n` |
| gm-ex-911/other-data-2 | PASS | `Высота 21.0, двери закрыты\n` |
| gm-ex-911/other-data-3 | PASS | `Высота 1.1, двери открыть\n` |
| gm-ex-912 | PASS | `-175\n` |
| gm-ex-912/other-data | PASS | `-170\n` |
| gm-ex-912/other-data-2 | PASS | `-5\n` |
| gm-ex-912/other-data-3 | PASS | `-145\n` |
| gm-ex-913 | PASS | `-30 -15 0 15 30\n` |
| gm-ex-913/other-data | PASS | `0\n` |
| gm-ex-913/other-data-2 | PASS | `-45 45\n` |
| gm-ex-913/other-data-3 | PASS | `-45 -15 15 45\n` |
| gm-ex-914 | PASS | `True\n` |
| gm-ex-914/other-data | PASS | `False\n` |
| gm-ex-914/other-data-2 | PASS | `False\n` |
| gm-ex-914/other-data-3 | PASS | `True\n` |
| gm-ex-915 | PASS | `впереди слева\nразворот\n` |
| gm-ex-915/other-data | PASS | `сзади справа\nпрямо\n` |
| gm-ex-915/other-data-2 | PASS | `сзади слева\nвпереди справа\n` |
| gm-ex-916 | PASS | `3 7\n` |
| gm-ex-916/other-data | PASS | `0 10\n` |
| gm-ex-916/other-data-2 | PASS | `-2 4\n` |
| gm-ex-917 | PASS | `1\n` |
| gm-ex-917/other-data | PASS | `-1\n` |
| gm-ex-917/other-data-2 | PASS | `1\n` |
| gm-ex-918 | PASS | `3.0 4.0\n` |
| gm-ex-918/other-data | PASS | `3.0 2.0\n` |
| gm-ex-918/other-data-2 | PASS | `1.4 4.8\n` |
| gm-ex-918/other-data-3 | PASS | `1.0 2.0\n` |
| gm-ex-919 | PASS | `6.0 10.0\n` |
| gm-ex-919/other-data | PASS | `7.5 20.0\n` |
| gm-ex-919/other-data-2 | PASS | `-8.0 5.0\n` |
| gm-ex-920 | PASS | `5.0 3.0\n` |
| gm-ex-920/other-data | PASS | `10.0 0.0\n` |
| gm-ex-920/other-data-2 | PASS | `1.0 2.0\n` |
| gm-ex-920/other-data-3 | PASS | `5.0 -2.0\n` |
| gm-ex-921 | PASS | `4 5 9\n` |
| gm-ex-921/other-data | PASS | `1 5 6 7\n` |
| gm-ex-921/other-data-2 | PASS | `3 6 9\n` |
| gm-ex-922 | PASS | `True\n` |
| gm-ex-922/other-data | PASS | `False\n` |
| gm-ex-922/other-data-2 | PASS | `True\n` |
| gm-ex-923 | PASS | `9.0 13.0\n` |
| gm-ex-923/other-data | PASS | `3.0 1.0\n` |
| gm-ex-923/other-data-2 | PASS | `-2.0 -2.0\n` |
| gm-ex-924 | PASS | `30\n` |
| gm-ex-924/other-data | PASS | `90\n` |
| gm-ex-924/other-data-2 | PASS | `-175\n` |
| gp-ex-001 | PASS | `скорость 2, место 7\n` |
| gp-ex-001/other-data | PASS | `скорость 8, место 14.5\n` |
| gp-ex-001/other-data-2 | PASS | `скорость 6, место 15\n` |
| gp-ex-002 | PASS | `1.00\n5.00\n` |
| gp-ex-002/other-data | PASS | `1.00\n` |
| gp-ex-002/other-data-2 | PASS | `36.00\n0.00\n` |
| gp-ex-003 | PASS | `ускорение 3\n` |
| gp-ex-003/other-data | PASS | `ускорение 0\n` |
| gp-ex-003/other-data-2 | PASS | `ускорение -6\n` |
| gp-ex-004 | PASS | `2 кг: 3.5\n0 кг: 1\n` |
| gp-ex-004/other-data | PASS | `5 кг: 2\n0 кг: 1\n` |
| gp-ex-004/other-data-2 | PASS | `4 кг: 0\n1 кг: 1\n` |
| gp-ex-005 | PASS | `5 м: 1.00 с, 10.0 м/с\n20 м: 2.00 с, 20.0 м/с\n` |
| gp-ex-005/other-data | PASS | `10 м: 1.41 с, 14.1 м/с\n` |
| gp-ex-005/other-data-2 | PASS | `45 м: 3.00 с, 30.0 м/с\n0 м: 0.00 с, 0.0 м/с\n` |
| gp-ex-006 | PASS | `0.1: 10.00\n2.5: 2.00\n` |
| gp-ex-006/other-data | PASS | `0.4: 5.00\n` |
| gp-ex-006/other-data-2 | PASS | `10: 1.00\n1.6: 2.50\n` |
| gp-ex-007 | PASS | `притяжение 16.0, толчок 8.0\n` |
| gp-ex-007/other-data | PASS | `притяжение 24.0, толчок 12.0\n` |
| gp-ex-007/other-data-2 | PASS | `притяжение 50.0, толчок 10.0\n` |
| gp-ex-008 | PASS | `держал 0.05 с: высота 0.8 м\nдержал 1 с: высота 2.0 м\n` |
| gp-ex-008/other-data | PASS | `держал 0.2 с: высота 1.6 м\n` |
| gp-ex-008/other-data-2 | PASS | `держал 0 с: высота 0.5 м\nдержал 0.1 с: высота 1.2 м\n` |
| gp-ex-009 | PASS | `μ 0.05: 9.00 м\nμ 0.8: 0.56 м\n` |
| gp-ex-009/other-data | PASS | `μ 0.4: 1.13 м\n` |
| gp-ex-009/other-data-2 | PASS | `μ 0.05: 16.00 м\nμ 0.8: 1.00 м\n` |
| gp-ex-010 | PASS | `10°: 0.00 м/с²\n45°: 4.95 м/с²\n` |
| gp-ex-010/other-data | PASS | `30°: 5.00 м/с²\n` |
| gp-ex-010/other-data-2 | PASS | `60°: 3.66 м/с²\n0°: 0.00 м/с²\n` |
| gp-ex-011 | PASS | `тележка: -1.00 м/с\n` |
| gp-ex-011/other-data | PASS | `тележка: -1.00 м/с\n` |
| gp-ex-011/other-data-2 | PASS | `тележка: -0.40 м/с\n` |
| gp-ex-012 | PASS | `4 2\n` |
| gp-ex-012/other-data | PASS | `1\n` |
| gp-ex-012/other-data-2 | PASS | `6 4 3\n` |
| gp-ex-013 | PASS | `ударов: 3\n` |
| gp-ex-013/other-data | PASS | `ударов: 2\n` |
| gp-ex-013/other-data-2 | PASS | `ударов: 0\n` |
| gp-ex-014 | PASS | `-12 → 0: урон 20\n-6 → 0: урон 0\n` |
| gp-ex-014/other-data | PASS | `-20 → -15: урон 0\n` |
| gp-ex-014/other-data-2 | PASS | `-10 → 8: урон 50\n0 → 0: урон 0\n` |
| gp-ex-015 | PASS | `сажать в 2 м от опоры\n` |
| gp-ex-015/other-data | PASS | `сажать в 1 м от опоры\n` |
| gp-ex-015/other-data-2 | PASS | `сажать в 1.5 м от опоры\n` |
| gp-ex-016 | PASS | `скорость 2.00 рад/с, угол 1.10 рад\n` |
| gp-ex-016/other-data | PASS | `скорость 1.00 рад/с, угол 0.55 рад\n` |
| gp-ex-016/other-data-2 | PASS | `скорость 0.00 рад/с, угол 0.00 рад\n` |
| gp-ex-017 | PASS | `высота центра 0.57 м\n` |
| gp-ex-017/other-data | PASS | `высота центра 1.25 м\n` |
| gp-ex-017/other-data-2 | PASS | `высота центра 0.88 м\n` |
| gp-ex-018 | PASS | `стоит\n` |
| gp-ex-018/other-data | PASS | `падает вправо\n` |
| gp-ex-018/other-data-2 | PASS | `стоит\n` |
| gp-ex-019 | PASS | `c = 40.0\n` |
| gp-ex-019/other-data | PASS | `c = 40.0\n` |
| gp-ex-019/other-data-2 | PASS | `c = 20.0\n` |
| gp-ex-020 | PASS | `камера в 9.52\n` |
| gp-ex-020/other-data | PASS | `камера в 3.29\n` |
| gp-ex-020/other-data-2 | PASS | `камера в 0.18\n` |
| gp-ex-021 | PASS | `1 с: 0.248 м\n2 с: 0.993 м\n` |
| gp-ex-021/other-data | PASS | `3 с: 2.234 м\n` |
| gp-ex-021/other-data-2 | PASS | `0.5 с: 0.062 м\n10 с: 24.824 м\n` |
| gp-ex-022 | PASS | `место <3, 0>, скорость <0, 2>\n` |
| gp-ex-022/other-data | PASS | `место <0, 3>, скорость <1, -2>\n` |
| gp-ex-022/other-data-2 | PASS | `место <1, 1>, скорость <5, 5>\n` |
| gp-ex-023 | PASS | `дальше всего была в 1.01\n` |
| gp-ex-023/other-data | PASS | `дальше всего была в 1.00\n` |
| gp-ex-023/other-data-2 | PASS | `дальше всего была в 1.01\n` |
| gp-ex-024 | PASS | `0 5 2\n` |
| gp-ex-024/other-data | PASS | `0 0 1\n` |
| gp-ex-024/other-data-2 | PASS | `5 5 0\n` |
| gp-ex-025 | PASS | `False\n` |
| gp-ex-025/other-data | PASS | `True\n` |
| gp-ex-025/other-data-2 | PASS | `False\n` |
| gp-ex-026 | PASS | `пар: 5\n` |
| gp-ex-026/other-data | PASS | `пар: 0\n` |
| gp-ex-026/other-data-2 | PASS | `пар: 5\n` |
| gp-ex-027 | PASS | `безопасно до 10.0 м/с\n` |
| gp-ex-027/other-data | PASS | `безопасно до 3.0 м/с\n` |
| gp-ex-027/other-data-2 | PASS | `безопасно до 120.0 м/с\n` |
| gp-ex-028 | PASS | `остановилась в 10\n` |
| gp-ex-028/other-data | PASS | `остановилась в 3\n` |
| gp-ex-028/other-data-2 | PASS | `остановилась в 12\n` |
| gp-ex-029 | PASS | `<0, 2>\n` |
| gp-ex-029/other-data | PASS | `<-3, 2>\n` |
| gp-ex-029/other-data-2 | PASS | `<0, 0>\n` |
| gp-ex-030 | PASS | `0.2 м, 90°: шагает\n3 м, 90°: упёрся\n5 м, 30°: идёт\n` |
| gp-ex-030/other-data | PASS | `0.4 м, 60°: упёрся\n0.3 м, 90°: шагает\n` |
| gp-ex-030/other-data-2 | PASS | `0.1 м, 45°: идёт\n9 м, 46°: упёрся\n` |
| gp-ex-031 | PASS | `осядет на 0.100 м\n` |
| gp-ex-031/other-data | PASS | `осядет на 0.076 м\n` |
| gp-ex-031/other-data-2 | PASS | `осядет на 0.600 м\n` |
| gp-ex-032 | PASS | `1: <0, 10>\n0.5: <2, 10>\n` |
| gp-ex-032/other-data | PASS | `0: <4, 10>\n` |
| gp-ex-032/other-data-2 | PASS | `0.25: <3, 10>\n` |
| gp-ex-901 | PASS | `тормозной путь 19.5 м\nтормозить с отметки 80.5 м\n` |
| gp-ex-901/other-data | PASS | `тормозной путь 79.0 м\nтормозить с отметки 21.0 м\n` |
| gp-ex-901/other-data-2 | PASS | `тормозной путь 39.5 м\nтормозить с отметки 60.5 м\n` |
| gp-ex-902 | PASS | `проехал 24.0 м\nу двери\n` |
| gp-ex-902/other-data | PASS | `проехал 80.0 м\nвстречайте Миру\n` |
| gp-ex-902/other-data-2 | PASS | `проехал 96.0 м\nвстречайте Миру\n` |
| gp-ex-903 | PASS | `раскрывать на 10 м, у земли 5.0 м/с\n` |
| gp-ex-903/other-data | PASS | `раскрывать на 5 м, у земли 7.3 м/с\n` |
| gp-ex-903/other-data-2 | PASS | `не спасти\n` |
| gp-ex-903/other-data-3 | PASS | `раскрывать на 0 м, у земли 44.7 м/с\n` |
| gp-ex-904 | PASS | `прыжков: 1\n` |
| gp-ex-904/other-data | PASS | `прыжков: 1\n` |
| gp-ex-904/other-data-2 | PASS | `прыжков: 2\n` |
| gp-ex-905 | PASS | `участок 3, проехал 0.2 м по нему\n` |
| gp-ex-905/other-data | PASS | `столовая\n` |
| gp-ex-905/other-data-2 | PASS | `участок 1, проехал 2.0 м по нему\n` |
| gp-ex-905/other-data-3 | PASS | `участок 3, проехал 2.4 м по нему\n` |
| gp-ex-906 | PASS | `e 0: 4.00 и 4.00\ne 0.5: 3.00 и 6.00\ne 1: 2.00 и 8.00\n` |
| gp-ex-906/other-data | PASS | `e 0: 0.00 и 0.00\ne 0.5: -1.00 и 1.00\ne 1: -2.00 и 2.00\n` |
| gp-ex-906/other-data-2 | PASS | `e 0: 1.00 и 3.00\ne 0.5: 1.00 и 3.00\ne 1: 1.00 и 3.00\n` |
| gp-ex-906/other-data-3 | PASS | `e 0.25: 3.50 и 5.00\n` |
| gp-ex-907 | PASS | `энергия выросла в записи 4\n` |
| gp-ex-907/other-data | PASS | `энергия выросла в записи 4\n` |
| gp-ex-907/other-data-2 | PASS | `энергия выросла в записи 2\n` |
| gp-ex-908 | PASS | `пересадить Кай\n` |
| gp-ex-908/other-data | PASS | `откроем\n` |
| gp-ex-908/other-data-2 | PASS | `зовите Тимура\n` |
| gp-ex-908/other-data-3 | PASS | `пересадить Кай\n` |
| gp-ex-909 | PASS | `как сложили: 7.4 м/с\nтяжёлое вниз: 12.4 м/с\n` |
| gp-ex-909/other-data | PASS | `как сложили: 11.6 м/с\nтяжёлое вниз: 11.9 м/с\n` |
| gp-ex-909/other-data-2 | PASS | `как сложили: 11.0 м/с\nтяжёлое вниз: 18.6 м/с\n` |
| gp-ex-910 | PASS | `c 2: 276 шагов\nc 12: 79 шагов\nc 60: 496 шагов\nлучшее: 12\n` |
| gp-ex-910/other-data | PASS | `c 0.5: 1158 шагов\nc 6: 86 шагов\nлучшее: 6\n` |
| gp-ex-910/other-data-2 | PASS | `c 90: 747 шагов\nc 30: 243 шагов\nлучшее: 30\n` |
| gp-ex-911 | PASS | `звено 1: 1.01\nзвено 2: 1.00\nзвено 3: 1.00\n` |
| gp-ex-911/other-data | PASS | `звено 1: 2.00\nзвено 2: 2.00\nзвено 3: 1.00\n` |
| gp-ex-911/other-data-2 | PASS | `звено 1: 1.75\nзвено 2: 1.38\nзвено 3: 1.00\n` |
| gp-ex-911/other-data-3 | PASS | `звено 1: 1.00\nзвено 2: 1.00\nзвено 3: 1.00\n` |
| gp-ex-912 | PASS | `0.1: 1.00\n0.5: 1.03\n1: 1.00\n1.5: 1.51\n2.1: в гардеробе\nберём 1\n` |
| gp-ex-912/other-data | PASS | `0.1: 1.00\n0.5: 1.03\n1: 1.00\n1.5: 1.51\n2.1: в гардеробе\nберём 1.5\n` |
| gp-ex-912/other-data-2 | PASS | `0.1: 1.00\n0.5: 1.03\n1: 1.00\n1.5: 1.51\n2.1: в гардеробе\nберём 0\n` |
| gp-ex-913 | PASS | `Мира-Кай, Кай-Дельта, Рен-Иона\nпроверок 6\n` |
| gp-ex-913/other-data | PASS | `Мира-Кай, Мира-Рен, Кай-Рен, Кай-Дельта, Рен-Дельта, Рен-Иона\nпроверок 9\n` |
| gp-ex-913/other-data-2 | PASS | `Рен-Иона\nпроверок 5\n` |
| gp-ex-914 | PASS | `застряла в щите 30\n` |
| gp-ex-914/other-data | PASS | `вылетела, скорость 130\n` |
| gp-ex-914/other-data-2 | PASS | `застряла в щите 9.9\n` |
| gp-ex-914/other-data-3 | PASS | `вылетела, скорость 250\n` |
| gp-ex-915 | PASS | `курьер в <6, 5>\n` |
| gp-ex-915/other-data | PASS | `курьер в <5, 6>\n` |
| gp-ex-915/other-data-2 | PASS | `курьер в <3, 1>\n` |
| gp-ex-915/other-data-3 | PASS | `курьер в <10, 6>\n` |
| gp-ex-916 | PASS | `осадка 0.20 м\n` |
| gp-ex-916/other-data | PASS | `осадка 0.45 м\n` |
| gp-ex-916/other-data-2 | PASS | `утонула\n` |
| gp-ex-916/other-data-3 | PASS | `осадка 0.10 м\n` |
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
| int-ex-102 | PASS | `READY\n` |
| int-ex-102/other-data | PASS | `OUTSIDE\n` |
| int-ex-103 | PASS | `WELCOME\n` |
| int-ex-103/other-data | PASS | `LATER\n` |
| int-ex-104 | PASS | `VALID\n` |
| int-ex-104/other-data | PASS | `INVALID\n` |
| int-ex-105 | PASS | `3\n` |
| int-ex-105/other-data | PASS | `2\n` |
| int-ex-106 | PASS | `120\n` |
| int-ex-106/other-data | PASS | `140\n` |
| int-ex-107 | PASS | `south\n` |
| int-ex-107/other-data | PASS | `north\n` |
| int-ex-108 | PASS | `1\n` |
| int-ex-108/other-data | PASS | `2\n` |
| int-ex-109 | PASS | `Map with North\n` |
| int-ex-109/other-data | PASS | `Map with Harbor\n` |
| int-ex-110 | PASS | `STUCK\n` |
| int-ex-110/other-data | PASS | `CLEAR\n` |
| int-ex-111 | PASS | `tea\n` |
| int-ex-111/other-data | PASS | `soup\n` |
| int-ex-112 | PASS | `2\n` |
| int-ex-112/other-data | PASS | `1\n` |
| int-ex-113 | PASS | `2\n` |
| int-ex-113/other-data | PASS | `3\n` |
| int-ex-114 | PASS | `North\n` |
| int-ex-114/other-data | PASS | `NOT FOUND\n` |
| int-ex-115 | PASS | `1:3000\n2:1000\n` |
| int-ex-115/other-data | PASS | `1:3000\n2:1400\n` |
| int-ex-116 | PASS | `Night Maps\nOld Bridges\n` |
| int-ex-116/other-data | PASS | `Night Maps\nOld Bridges\nRiver Lights\n` |
| int-ex-117 | PASS | `North,Harbor\n` |
| int-ex-117/other-data | PASS | `North\n` |
| int-ex-118 | PASS | `Part 42\n` |
| int-ex-118/other-data | PASS | `BAD PART:FormatException\n` |
| int-ex-119 | PASS | `2\n` |
| int-ex-119/other-data | PASS | `3\n` |
| int-ex-120 | PASS | `2\n` |
| int-ex-120/other-data | PASS | `3\n` |
| int-ex-121 | PASS | `42\n` |
| int-ex-121/other-data | PASS | `67\n` |
| int-ex-122 | PASS | `North>South\n` |
| int-ex-122/other-data | PASS | `North>Harbor\n` |
| int-ex-123 | PASS | `55\n` |
| int-ex-123/other-data | PASS | `70\n` |
| int-ex-124 | PASS | `READY\n` |
| int-ex-124/other-data | PASS | `STOPPED\n` |
| int-ex-125 | PASS | `FAILED\n` |
| int-ex-125/other-data | PASS | `19\n` |
| int-ex-126 | PASS | `PASS\n` |
| int-ex-126/other-data | PASS | `FAIL\n` |
| int-ex-127 | PASS | `STABLE\n` |
| int-ex-127/other-data | PASS | `WARMER\n` |
| int-ex-128 | PASS | `DELAY:10\n` |
| int-ex-128/other-data | PASS | `DELAY:6\n` |
| int-ex-129 | PASS | `40;55\n` |
| int-ex-129/other-data | PASS | `40;48\n` |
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
| jun-ex-059 | PASS | `Night   \|003\nOpen:004\n` |
| jun-ex-059/other-data | PASS | `Night   \|012\nOpen:008\n` |
| jun-ex-060 | PASS | `B..\n.B.\n..B\n` |
| jun-ex-060/other-data | PASS | `B.\n.B\n..\n` |
| jun-ex-061 | PASS | `2\n` |
| jun-ex-061/other-data | PASS | `1\n` |
| jun-ex-062 | PASS | `Reminder\n` |
| jun-ex-062/other-data | PASS | `No due date\n` |
| jun-ex-063 | PASS | `Low\n` |
| jun-ex-063/other-data | PASS | `Normal\n` |
| jun-ex-064 | PASS | `22.05\n` |
| jun-ex-064/other-data | PASS | `21.00\n` |
| jun-ex-065 | PASS | `0 1 0\n0 0 1\n` |
| jun-ex-065/other-data | PASS | `0 0 1\n0 1 0\n` |
| jun-ex-066 | PASS | `SAFE\n` |
| jun-ex-066/other-data | PASS | `CLEAR\n` |
| jun-ex-067 | PASS | `Packages: 2\nWeight: 13\n` |
| jun-ex-067/other-data | PASS | `Packages: 3\nWeight: 15\n` |
| jun-ex-068 | PASS | `2\n` |
| jun-ex-068/other-data | PASS | `3\n` |
| jun-ex-069 | PASS | `New\n` |
| jun-ex-069/other-data | PASS | `Old\n` |
| jun-ex-070 | PASS | `Warmer\n` |
| jun-ex-070/other-data | PASS | `Cooling\n` |
| jun-ex-071 | PASS | `2021: 1\n2024: 2\n` |
| jun-ex-071/other-data | PASS | `2021: 1\n2022: 1\n2024: 1\n` |
| jun-ex-072 | PASS | `Harbor\n` |
| jun-ex-072/other-data | PASS | `North\n` |
| jun-ex-073 | PASS | `Enough\n` |
| jun-ex-073/other-data | PASS | `Recharge\n` |
| jun-ex-074 | PASS | `Returned\n` |
| jun-ex-074/other-data | PASS | `Tool not borrowed: wrench\n` |
| jun-ex-075 | PASS | `1\n` |
| jun-ex-075/other-data | PASS | `2\n` |
| jun-ex-076 | PASS | `B2: 9\n` |
| jun-ex-076/other-data | PASS | `A7: 10\n` |
| jun-ex-077 | PASS | `Noor\n` |
| jun-ex-077/other-data | PASS | `Mira\n` |
| jun-ex-078 | PASS | `Archive\n` |
| jun-ex-078/other-data | PASS | `Market\n` |
| jun-ex-079 | PASS | `4\n` |
| jun-ex-079/other-data | PASS | `3\n` |
| jun-ex-080 | PASS | `On time\n` |
| jun-ex-080/other-data | PASS | `Wait\n` |
| jun-ex-081 | PASS | `new: 2\ndone: 1\n` |
| jun-ex-081/other-data | PASS | `done: 2\nnew: 1\n` |
| jun-ex-082 | PASS | `2\n` |
| jun-ex-082/other-data | PASS | `1\n` |
| jun-ex-083 | PASS | `50\n` |
| jun-ex-083/other-data | PASS | `55\n` |
| jun-ex-084 | PASS | `ВЫХОД\n` |
| jun-ex-084/other-data | PASS | `ПОРТ\n` |
| jun-ex-085 | PASS | `Delay: 6 min\n` |
| jun-ex-085/other-data | PASS | `Delay: 12 min\n` |
| jun-ex-086 | PASS | `3\n` |
| jun-ex-086/other-data | PASS | `2\n` |

Итог: **2158/2158**.

Повторить: `npm run content:verify-dotnet`.