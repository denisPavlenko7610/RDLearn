# CF-203 — C# эталоны в браузерном WASM runner

Проверено: 2026-12-29T23:29:27.156Z. Chromium headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 10); нормализованы только CRLF/LF.

| ID | Результат | Статус runner | Ожидалось | Получено |
|---|---|---|---|---|
| adv-ex-001 | PASS | passed | `2\n` | `2\n` |
| adv-ex-002 | PASS | passed | `2\n` | `2\n` |
| adv-ex-003 | PASS | passed | `фильтр,насос\n` | `фильтр,насос\n` |
| adv-ex-004 | PASS | passed | `1 2 фильтр,насос\n` | `1 2 фильтр,насос\n` |
| adv-ex-005 | PASS | passed | `2,3 -> 3,3\n` | `2,3 -> 3,3\n` |
| adv-ex-006 | PASS | passed | `3 4\n` | `3 4\n` |
| adv-ex-007 | PASS | passed | `12\n` | `12\n` |
| adv-ex-008 | PASS | passed | `40,15,70\n` | `40,15,70\n` |
| adv-ex-009 | PASS | passed | `True\n` | `True\n` |
| adv-ex-010 | PASS | passed | `ошибка: min\n` | `ошибка: min\n` |
| adv-ex-011 | PASS | passed | `4\n` | `4\n` |
| adv-ex-012 | PASS | passed | `не найден\n` | `не найден\n` |
| adv-ex-013 | PASS | passed | `3 4\n` | `3 4\n` |
| adv-ex-014 | PASS | passed | `0 1 2 ` | `0 1 2 ` |
| adv-ex-015 | PASS | passed | `0;1;2;\n` | `0;1;2;\n` |
| adv-ex-016 | PASS | passed | `3 5 6 ` | `3 5 6 ` |
| adv-ex-017 | PASS | passed | `9\n` | `9\n` |
| adv-ex-018 | PASS | passed | `4 14\n` | `4 14\n` |
| adv-ex-019 | PASS | passed | `99,0,12,42\n` | `99,0,12,42\n` |
| adv-ex-020 | PASS | passed | `19\n` | `19\n` |
| adv-ex-021 | PASS | passed | `1,4,6,4\n` | `1,4,6,4\n` |
| adv-ex-022 | PASS | passed | `1,2 9\n` | `1,2 9\n` |
| adv-ex-023 | PASS | passed | `3\n` | `3\n` |
| adv-ex-024 | PASS | passed | `сбой\n0\n` | `сбой\n0\n` |
| adv-ex-025 | PASS | passed | `есть\nнет\n` | `есть\nнет\n` |
| adv-ex-026 | PASS | passed | `False 4\n` | `False 4\n` |
| adv-ex-027 | PASS | passed | `тревога\nпроверка\nотчёт\n` | `тревога\nпроверка\nотчёт\n` |
| adv-ex-028 | PASS | passed | `насос\nклапан\nдатчик\n` | `насос\nклапан\nдатчик\n` |
| adv-ex-029 | PASS | passed | `1 4\n` | `1 4\n` |
| adv-ex-030 | PASS | passed | `1,4,9\n` | `1,4,9\n` |
| adv-ex-031 | PASS | passed | `10 99\n` | `10 99\n` |
| adv-ex-032 | PASS | passed | `7\n` | `7\n` |
| adv-ex-033 | PASS | passed | `1,4,9\n` | `1,4,9\n` |
| adv-ex-034 | PASS | passed | `6 3\n` | `6 3\n` |
| adv-ex-035 | PASS | passed | `Мира Кай Рен ` | `Мира Кай Рен ` |
| adv-ex-036 | PASS | passed | `-1,0,2147483647\n` | `-1,0,2147483647\n` |
| adv-ex-037 | PASS | passed | `4 10 4\n` | `4 10 4\n` |
| adv-ex-038 | PASS | passed | `5,7\n` | `5,7\n` |
| adv-ex-039 | PASS | passed | `A 5\nB 1\n` | `A 5\nB 1\n` |
| adv-ex-040 | PASS | passed | `2,5,5,9\n` | `2,5,5,9\n` |
| adv-ex-041 | PASS | passed | `температура\nнеизвестный\nдавление\n` | `температура\nнеизвестный\nдавление\n` |
| adv-ex-042 | PASS | passed | `1 12\n2 0\n` | `1 12\n2 0\n` |
| adv-ex-043 | PASS | passed | `Кай:фильтр,Рен:насос,Рен:кабель\n` | `Кай:фильтр,Рен:насос,Рен:кабель\n` |
| adv-ex-044 | PASS | passed | `1,2,3\n` | `1,2,3\n` |
| adv-ex-045 | PASS | passed | `0\n` | `0\n` |
| adv-ex-046 | PASS | passed | `3 18\n` | `3 18\n` |
| adv-ex-047 | PASS | passed | `4,6,8\n` | `4,6,8\n` |
| adv-ex-048 | PASS | passed | `4,6,8\n` | `4,6,8\n` |
| adv-ex-049 | PASS | passed | `сбой насоса\n` | `сбой насоса\n` |
| adv-ex-050 | PASS | passed | `насос\nклапан\n` | `насос\nклапан\n` |
| adv-ex-051 | PASS | passed | `3\n` | `3\n` |
| adv-ex-052 | PASS | passed | `отмена\n` | `отмена\n` |
| adv-ex-053 | PASS | passed | `1,2\n` | `1,2\n` |
| adv-ex-054 | PASS | passed | `40\n` | `40\n` |
| adv-ex-055 | PASS | passed | `дальний\n` | `дальний\n` |
| adv-ex-056 | PASS | passed | `резерв\n` | `резерв\n` |
| adv-ex-057 | PASS | passed | `6\n` | `6\n` |
| adv-ex-058 | PASS | passed | `3\n` | `3\n` |
| adv-ex-059 | PASS | passed | `таймаут\n` | `таймаут\n` |
| adv-ex-060 | PASS | passed | `таймаут\n` | `таймаут\n` |
| adv-ex-061 | PASS | passed | `2\n` | `2\n` |
| adv-ex-062 | PASS | passed | `8\n` | `8\n` |
| adv-ex-063 | PASS | passed | `6 4 10\n` | `6 4 10\n` |
| adv-ex-064 | PASS | passed | `не хватает\n10\n` | `не хватает\n10\n` |
| adv-ex-065 | PASS | passed | `5\n` | `5\n` |
| adv-ex-066 | PASS | passed | `9\n` | `9\n` |
| adv-ex-067 | PASS | passed | `2\n` | `2\n` |
| adv-ex-068 | PASS | passed | `сбой\n1\n` | `сбой\n1\n` |
| adv-ex-069 | PASS | passed | `2\n` | `2\n` |
| adv-ex-070 | PASS | passed | `70 70 1\n` | `70 70 1\n` |
| adv-ex-071 | PASS | passed | `6\n` | `6\n` |
| adv-ex-072 | PASS | passed | `2\n` | `2\n` |
| adv-ex-073 | PASS | passed | `1 2\n` | `1 2\n` |
| adv-ex-074 | PASS | passed | `открыт\n` | `открыт\n` |
| adv-ex-075 | PASS | passed | `тревога\n` | `тревога\n` |
| adv-ex-076 | PASS | passed | `буфер\nсеть\n` | `буфер\nсеть\n` |
| adv-ex-077 | PASS | passed | `3\n` | `3\n` |
| adv-ex-078 | PASS | passed | `5 3\n` | `5 3\n` |
| adv-ex-079 | PASS | passed | `{"Level":3,"Name":"base"}\nTrue\n` | `{"Level":3,"Name":"base"}\nTrue\n` |
| adv-ex-080 | PASS | passed | `"3;4" Point { X = 3, Y = 4 }\n` | `"3;4" Point { X = 3, Y = 4 }\n` |
| adv-ex-081 | PASS | passed | `2 21 C\n` | `2 21 C\n` |
| adv-ex-082 | PASS | passed | `версия 7\n` | `версия 7\n` |
| adv-ex-083 | PASS | passed | `отклонено\n` | `отклонено\n` |
| adv-ex-084 | PASS | passed | `повреждено\n` | `повреждено\n` |
| adv-ex-085 | PASS | passed | `0\n` | `0\n` |
| adv-ex-086 | PASS | passed | `42 True\n` | `42 True\n` |
| adv-ex-087 | PASS | passed | `в срок\n` | `в срок\n` |
| adv-ex-088 | PASS | passed | `1\n` | `1\n` |
| adv-ex-089 | PASS | passed | `3 0\n` | `3 0\n` |
| adv-ex-090 | PASS | passed | `нет\n` | `нет\n` |
| adv-ex-091 | PASS | passed | `True\n` | `True\n` |
| adv-ex-092 | PASS | passed | `False\n` | `False\n` |
| adv-ex-093 | PASS | passed | `event=login user=mira\n` | `event=login user=mira\n` |
| adv-ex-094 | PASS | passed | `user=mira\ntoken=***\nsize=6\n` | `user=mira\ntoken=***\nsize=6\n` |
| adv-ex-095 | PASS | passed | `True 5050\n` | `True 5050\n` |
| adv-ex-096 | PASS | passed | `701 True\n` | `701 True\n` |
| adv-ex-097 | PASS | passed | `Name=Кай\nLevel=3\n` | `Name=Кай\nLevel=3\n` |
| adv-ex-098 | PASS | passed | `нет\n` | `нет\n` |
| adv-ex-099 | PASS | passed | `start,stop\n` | `start,stop\n` |
| adv-ex-100 | PASS | passed | `нет\n` | `нет\n` |
| adv-ex-101 | PASS | passed | `True\n` | `True\n` |
| adv-ex-102 | PASS | passed | `норма\n` | `норма\n` |
| adv-ex-103 | PASS | passed | `N-1 5 C\n` | `N-1 5 C\n` |
| adv-ex-104 | PASS | passed | `нет поля: Unit\n` | `нет поля: Unit\n` |
| adv-ex-105 | PASS | passed | `2\n` | `2\n` |
| adv-ex-106 | PASS | passed | `1\n` | `1\n` |
| adv-ex-107 | PASS | passed | `pong\n` | `pong\n` |
| adv-ex-108 | PASS | passed | `pong\nполдень\n` | `pong\nполдень\n` |
| adv-ex-109 | PASS | passed | `итого 5\n` | `итого 5\n` |
| adv-ex-110 | PASS | passed | `8\n` | `8\n` |
| adv-ex-111 | PASS | passed | `3\n` | `3\n` |
| adv-ex-112 | PASS | passed | `отчёт: mira\nотчёт: ren\n` | `отчёт: mira\nотчёт: ren\n` |
| adv-ex-113 | PASS | passed | `1 3\n` | `1 3\n` |
| adv-ex-114 | PASS | passed | `не сохранено\n` | `не сохранено\n` |
| adv-ex-115 | PASS | passed | `80\n` | `80\n` |
| adv-ex-116 | PASS | passed | `70\n70\n` | `70\n70\n` |
| adv-ex-117 | PASS | passed | `всего 12\n` | `всего 12\n` |
| adv-ex-118 | PASS | passed | `True 3\n` | `True 3\n` |
| adv-ex-119 | PASS | passed | `pump=8\nvalve=7\n` | `pump=8\nvalve=7\n` |
| adv-ex-120 | PASS | passed | `{"pump":5,"valve":7}\nTrue\n` | `{"pump":5,"valve":7}\nTrue\n` |
| alg-ex-001 | PASS | passed | `1: 4 -> 4\n2: 7 -> 11\n3: 2 -> 13\n` | `1: 4 -> 4\n2: 7 -> 11\n3: 2 -> 13\n` |
| alg-ex-002 | PASS | passed | `9\n` | `9\n` |
| alg-ex-003 | PASS | passed | `5 6\n` | `5 6\n` |
| alg-ex-004 | PASS | passed | `повтор 9, проверок 4\n` | `повтор 9, проверок 4\n` |
| alg-ex-005 | PASS | passed | `10\n` | `10\n` |
| alg-ex-006 | PASS | passed | `1594323\nвызовов: 5\n` | `1594323\nвызовов: 5\n` |
| alg-ex-007 | PASS | passed | `5 3 8 0 0 0\n` | `5 3 8 0 0 0\n` |
| alg-ex-008 | PASS | passed | `1 5 4 3 2 6\n` | `1 5 4 3 2 6\n` |
| alg-ex-009 | PASS | passed | `90 70\n` | `90 70\n` |
| alg-ex-010 | PASS | passed | `-5, показание 2\n` | `-5, показание 2\n` |
| alg-ex-011 | PASS | passed | `5 8 99 12 16\n` | `5 8 99 12 16\n` |
| alg-ex-012 | PASS | passed | `2: 3 9\n` | `2: 3 9\n` |
| alg-ex-013 | PASS | passed | `17\n10\n7\n` | `17\n10\n7\n` |
| alg-ex-014 | PASS | passed | `отрезков 3, шагов 4\n` | `отрезков 3, шагов 4\n` |
| alg-ex-015 | PASS | passed | `нет\n` | `нет\n` |
| alg-ex-016 | PASS | passed | `e\n` | `e\n` |
| alg-ex-017 | PASS | passed | `3 6\n2 5\n1 4\n` | `3 6\n2 5\n1 4\n` |
| alg-ex-018 | PASS | passed | `20\n` | `20\n` |
| alg-ex-019 | PASS | passed | `4 4 4 8 8\n` | `4 4 4 8 8\n` |
| alg-ex-020 | PASS | passed | `3 гостей в 12\n` | `3 гостей в 12\n` |
| alg-ex-021 | PASS | passed | `3 1 4 1 5\nвместимость 8, копирований 6\n` | `3 1 4 1 5\nвместимость 8, копирований 6\n` |
| alg-ex-022 | PASS | passed | `20 40\nудалено 3\n` | `20 40\nудалено 3\n` |
| alg-ex-023 | PASS | passed | `Порт → Рынок → Депо\n` | `Порт → Рынок → Депо\n` |
| alg-ex-024 | PASS | passed | `цикл с узла 2\n` | `цикл с узла 2\n` |
| alg-ex-025 | PASS | passed | `ошибка в символе 11\n` | `ошибка в символе 11\n` |
| alg-ex-026 | PASS | passed | `16\n` | `16\n` |
| alg-ex-027 | PASS | passed | `Вера, Марк, Кай\n` | `Вера, Марк, Кай\n` |
| alg-ex-028 | PASS | passed | `6 9 7 \| сумма 22\n` | `6 9 7 \| сумма 22\n` |
| alg-ex-029 | PASS | passed | `забрали 2\nзабрали 0\nосталось: 1 \n` | `забрали 2\nзабрали 0\nосталось: 1 \n` |
| alg-ex-030 | PASS | passed | `5 5 5 5 4\nсравнений 10\n` | `5 5 5 5 4\nсравнений 10\n` |
| alg-ex-031 | PASS | passed | `лампа: 3\nнасос: 2\nклапан: 1\nбольше всего: лампа\n` | `лампа: 3\nнасос: 2\nклапан: 1\nбольше всего: лампа\n` |
| alg-ex-032 | PASS | passed | `0 3\n` | `0 3\n` |
| alg-ex-033 | PASS | passed | `опись: 7 3 9\nповторы: 7 3\n` | `опись: 7 3 9\nповторы: 7 3\n` |
| alg-ex-034 | PASS | passed | `общие: 3 7\nпроверок 4\n` | `общие: 3 7\nпроверок 4\n` |
| alg-ex-035 | PASS | passed | `1 0 2 1 1\nсамая полная: 2\n` | `1 0 2 1 1\nсамая полная: 2\n` |
| alg-ex-036 | PASS | passed | `154 587 967 105 731 \| коллизий 0\n` | `154 587 967 105 731 \| коллизий 0\n` |
| alg-ex-037 | PASS | passed | `(3, 5): 3\n(1, 2): 1\n` | `(3, 5): 3\n(1, 2): 1\n` |
| alg-ex-038 | PASS | passed | `панелей 2\nA-7: 3\nB-1: 1\n` | `панелей 2\nA-7: 3\nB-1: 1\n` |
| alg-ex-039 | PASS | passed | `11\n20\nнет\nзаписей 2\n` | `11\n20\nнет\nзаписей 2\n` |
| alg-ex-040 | PASS | passed | `корзин 8, самая длинная 2, найдено 6\n` | `корзин 8, самая длинная 2, найдено 6\n` |
| alg-ex-041 | PASS | passed | `1 4 2 5\n1 2 4 5\n1 2 4 5\nобменов 4\n` | `1 4 2 5\n1 2 4 5\n1 2 4 5\nобменов 4\n` |
| alg-ex-042 | PASS | passed | `1 2 3 4 5\nпроходов 2, сравнений 7\n` | `1 2 3 4 5\nпроходов 2, сравнений 7\n` |
| alg-ex-043 | PASS | passed | `10 13 14 29 37\nобменов 3\n` | `10 13 14 29 37\nобменов 3\n` |
| alg-ex-044 | PASS | passed | `1 2 3 4 5 6\nсдвигов 1\n` | `1 2 3 4 5 6\nсдвигов 1\n` |
| alg-ex-045 | PASS | passed | `1 2 5 5 7 9 12 15\n` | `1 2 5 5 7 9 12 15\n` |
| alg-ex-046 | PASS | passed | `A2031 D2031 B2045 C2045\n` | `A2031 D2031 B2045 C2045\n` |
| alg-ex-047 | PASS | passed | `опора 5 на месте 2, верно: True\n` | `опора 5 на месте 2, верно: True\n` |
| alg-ex-048 | PASS | passed | `0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 5\nв пределе\n` | `0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 5\nв пределе\n` |
| alg-ex-049 | PASS | passed | `9 4 5 1 3 2\nкуча: True\n` | `9 4 5 1 3 2\nкуча: True\n` |
| alg-ex-050 | PASS | passed | `готовый: вставки 63, куча 593\nобратный: вставки 2016, куча 525\nслучайный: вставки 1090, куча 570\n` | `готовый: вставки 63, куча 593\nобратный: вставки 2016, куча 525\nслучайный: вставки 1090, куча 570\n` |
| alg-ex-201 | PASS | passed | `9 7 5 5 3 2\n` | `9 7 5 5 3 2\n` |
| alg-ex-202 | PASS | passed | `[книга]\n` | `[книга]\n` |
| alg-ex-203 | PASS | passed | `0 3 9 0 \| долго ждали: 1\n` | `0 3 9 0 \| долго ждали: 1\n` |
| alg-ex-204 | PASS | passed | `с ночи 4, худшая 33\n` | `с ночи 4, худшая 33\n` |
| alg-ex-205 | PASS | passed | `Порт — A1, A2\nРынок — B7\n` | `Порт — A1, A2\nРынок — B7\n` |
| alg-ex-206 | PASS | passed | `с 3, подряд 4\n` | `с 3, подряд 4\n` |
| alg-ex-207 | PASS | passed | `Orion\nMAST\nKai\nповторов 3\n` | `Orion\nMAST\nKai\nповторов 3\n` |
| alg-ex-208 | PASS | passed | `12: 2\n7: 3\n17: 4\n4: 0\n` | `12: 2\n7: 3\n17: 4\n4: 0\n` |
| alg-ex-209 | PASS | passed | `2 и 3\nпервая\n` | `2 и 3\nпервая\n` |
| alg-ex-210 | PASS | passed | `2 клапан\n3 насос\n7 насос\n7 насос\n7 клапан\n19 клапан\n20 насос\n` | `2 клапан\n3 насос\n7 насос\n7 насос\n7 клапан\n19 клапан\n20 насос\n` |
| alg-ex-211 | PASS | passed | `44\n` | `44\n` |
| alg-ex-212 | PASS | passed | `1 Mark 9\n1 Dasha 3\n1 Zoya 3\n2 Kai 5\n` | `1 Mark 9\n1 Dasha 3\n1 Zoya 3\n2 Kai 5\n` |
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
| cs-ex-047 | PASS | passed | `2700\n` | `2700\n` |
| cs-ex-048 | PASS | passed | `5\n100\n` | `5\n100\n` |
| cs-ex-049 | PASS | passed | `True\n` | `True\n` |
| cs-ex-050 | PASS | passed | `True\n` | `True\n` |
| cs-ex-051 | PASS | passed | `COLD\n` | `COLD\n` |
| cs-ex-052 | PASS | passed | `Screen SCR-07\n` | `Screen SCR-07\n` |
| cs-ex-053 | PASS | passed | `[1987] Night Maps\n` | `[1987] Night Maps\n` |
| cs-ex-054 | PASS | passed | `True\n` | `True\n` |
| cs-ex-055 | PASS | passed | `10\n22\n34\n46\n` | `10\n22\n34\n46\n` |
| cs-ex-056 | PASS | passed | `15\n` | `15\n` |
| cs-ex-057 | PASS | passed | `5\n` | `5\n` |
| cs-ex-058 | PASS | passed | `3\n10\n` | `3\n10\n` |
| cs-ex-059 | PASS | passed | `3 of 5\n` | `3 of 5\n` |
| cs-ex-060 | PASS | passed | `2\n4\n` | `2\n4\n` |
| cs-ex-061 | PASS | passed | `8\n5\n` | `8\n5\n` |
| cs-ex-062 | PASS | passed | `2700\n2700\n` | `2700\n2700\n` |
| cs-ex-063 | PASS | passed | `cocoa\ntoast\nsoup\n` | `cocoa\ntoast\nsoup\n` |
| cs-ex-064 | PASS | passed | `9\n` | `9\n` |
| cs-ex-065 | PASS | passed | `East: 2\nPort: 1\n` | `East: 2\nPort: 1\n` |
| cs-ex-066 | PASS | passed | `knee\n` | `knee\n` |
| cs-ex-067 | PASS | passed | `7\n` | `7\n` |
| cs-ex-068 | PASS | passed | `True\n` | `True\n` |
| cs-ex-069 | PASS | passed | `N7: 12\n` | `N7: 12\n` |
| cs-ex-070 | PASS | passed | `RADIO: HELP\nLAMP: HELP\n` | `RADIO: HELP\nLAMP: HELP\n` |
| cs-ex-071 | PASS | passed | `65\n1\n` | `65\n1\n` |
| cs-ex-072 | PASS | passed | `Atlas\nLights\nRiver\n` | `Atlas\nLights\nRiver\n` |
| cs-ex-073 | PASS | passed | `3\n7\n` | `3\n7\n` |
| csc-ex-001 | PASS | passed | `00000101\n` | `00000101\n` |
| csc-ex-002 | PASS | passed | `2900000000\n966666666\n` | `2900000000\n966666666\n` |
| csc-ex-003 | PASS | passed | `Bucket: 7\nChecks: 2\n` | `Bucket: 7\nChecks: 2\n` |
| csc-ex-004 | PASS | passed | `Longest: 1\n` | `Longest: 1\n` |
| dp-ex-001 | PASS | passed | `топливо 110, вода 50, всего 160\n` | `топливо 110, вода 50, всего 160\n` |
| dp-ex-002 | PASS | passed | `строк: 3\nмасло: 40 \| фильтр: 15 \| итого: 55\n` | `строк: 3\nмасло: 40 \| фильтр: 15 \| итого: 55\n` |
| dp-ex-003 | PASS | passed | `среднее: 0\n` | `среднее: 0\n` |
| dp-ex-004 | PASS | passed | `сумма: 12\nsum;12\n` | `сумма: 12\nsum;12\n` |
| dp-ex-005 | PASS | passed | `150\n` | `150\n` |
| dp-ex-006 | PASS | passed | `250\n` | `250\n` |
| dp-ex-007 | PASS | passed | `50\n16\n` | `50\n16\n` |
| dp-ex-008 | PASS | passed | `0: договор соблюдён\n0: договор соблюдён\n` | `0: договор соблюдён\n0: договор соблюдён\n` |
| dp-ex-009 | PASS | passed | `печать: отчёт\nпечать: отчёт\nскан\n` | `печать: отчёт\nпечать: отчёт\nскан\n` |
| dp-ex-010 | PASS | passed | `остаток: 50\nостаток: 50\n` | `остаток: 50\nостаток: 50\n` |
| dp-ex-011 | PASS | passed | `в памяти: A-1,A-2\n` | `в памяти: A-1,A-2\n` |
| dp-ex-012 | PASS | passed | `A-1: принят\nA-2: повторить позже\nA-3: принят\n` | `A-1: принят\nA-2: повторить позже\nA-3: принят\n` |
| dp-ex-013 | PASS | passed | `разведчик: взлетает, сканирует\nбур: копает\n` | `разведчик: взлетает, сканирует\nбур: копает\n` |
| dp-ex-014 | PASS | passed | `ход 1: Laser 50\nход 2: Laser 50\nход 3: Hammer 10\nход 4: Hammer 10\nочки: 120\n` | `ход 1: Laser 50\nход 2: Laser 50\nход 3: Hammer 10\nход 4: Hammer 10\nочки: 120\n` |
| dp-ex-015 | PASS | passed | `30: True, баланс 70\n500: False, баланс 70\n-50: False, баланс 70\n` | `30: True, баланс 70\n500: False, баланс 70\n-50: False, баланс 70\n` |
| dp-ex-016 | PASS | passed | `False\n100 + 10 = 110\n` | `False\n100 + 10 = 110\n` |
| dp-ex-017 | PASS | passed | `total;7\ntotal=7\nнеизвестный формат\n` | `total;7\ntotal=7\nнеизвестный формат\n` |
| dp-ex-018 | PASS | passed | `готово: total;12\nготово: {"total":12}\n` | `готово: total;12\nготово: {"total":12}\n` |
| dp-ex-019 | PASS | passed | `скорпион за укрытием: скала\nволк за укрытием: ель\n` | `скорпион за укрытием: скала\nволк за укрытием: ель\n` |
| dp-ex-020 | PASS | passed | `панель белая, кнопка синяя\nпанель чёрная, кнопка жёлтая\n` | `панель белая, кнопка синяя\nпанель чёрная, кнопка жёлтая\n` |
| dp-ex-021 | PASS | passed | `sensor/7: таймаут 5000, повторов 3\n` | `sensor/7: таймаут 5000, повторов 3\n` |
| dp-ex-022 | PASS | passed | `lamp: a\nlamp: a,b\n` | `lamp: a\nlamp: a,b\n` |
| dp-ex-023 | PASS | passed | `Шаблон: итоги, риски\nОтчёт: итоги, риски, графики\n` | `Шаблон: итоги, риски\nОтчёт: итоги, риски, графики\n` |
| dp-ex-024 | PASS | passed | `образец: дрон 100, танк 300\nволна: дрон 70, танк 300\n` | `образец: дрон 100, танк 300\nволна: дрон 70, танк 300\n` |
| dp-ex-025 | PASS | passed | `старт\nчитаю настройки\nяркость 80\nяркость 80\nяркость 80\n` | `старт\nчитаю настройки\nяркость 80\nяркость 80\nяркость 80\n` |
| dp-ex-026 | PASS | passed | `первая: записей 1, ждали 1\nвторая: записей 1, ждали 1\n` | `первая: записей 1, ждали 1\nвторая: записей 1, ждали 1\n` |
| dp-ex-027 | PASS | passed | `32F -> 0\n95F -> 35\n212F -> 100\n` | `32F -> 0\n95F -> 35\n212F -> 100\n` |
| dp-ex-028 | PASS | passed | `500: Paid\n1500: NotEnoughMoney\n-1: Failed\n` | `500: Paid\n1500: NotEnoughMoney\n-1: Failed\n` |
| dp-ex-029 | PASS | passed | `круг размера 5\nкоробка размера 5\n<круг size="5" />\n<коробка size="5" />\n` | `круг размера 5\nкоробка размера 5\n<круг size="5" />\n<коробка size="5" />\n` |
| dp-ex-030 | PASS | passed | `Speaker: 32\nSpeaker: 0\nLamp: 10\nLamp: 0\n` | `Speaker: 32\nSpeaker: 0\nLamp: 10\nLamp: 0\n` |
| dp-ex-031 | PASS | passed | `всего 125\nпустая 0\n` | `всего 125\nпустая 0\n` |
| dp-ex-032 | PASS | passed | `Станция\n  Обзор\n  Связь\n    Радио\n    Архив …\n  Выход\n` | `Станция\n  Обзор\n  Связь\n    Радио\n    Архив …\n  Выход\n` |
| dp-ex-033 | PASS | passed | `ответ на alpha\nклиент увидел ошибку\nget alpha \| ok \| get  \| ошибка\n` | `ответ на alpha\nклиент увидел ошибку\nget alpha \| ok \| get  \| ошибка\n` |
| dp-ex-034 | PASS | passed | `данные док\nданные шлюз\nданные док\nданные шлюз\nобращений к источнику: 3\n` | `данные док\nданные шлюз\nданные док\nданные шлюз\nобращений к источнику: 3\n` |
| dp-ex-035 | PASS | passed | `R4-14\n` | `R4-14\n` |
| dp-ex-036 | PASS | passed | `+ питание\n+ воздух\n! связь\n- воздух\n- питание\nзапуск отменён\n` | `+ питание\n+ воздух\n! связь\n- воздух\n- питание\nзапуск отменён\n` |
| dp-ex-037 | PASS | passed | `деревьев 4, создано видов 2\nTrue\n` | `деревьев 4, создано видов 2\nTrue\n` |
| dp-ex-038 | PASS | passed | `жук 70 / жук 100\n` | `жук 70 / жук 100\n` |
| dp-ex-039 | PASS | passed | `в списке: план\nв списке: схема\nзагрузка план\nрисую план\nрисую план\n` | `в списке: план\nв списке: схема\nзагрузка план\nрисую план\nрисую план\n` |
| dp-ex-040 | PASS | passed | `гость: нельзя, записей 12\nинженер: очищено, записей 0\n` | `гость: нельзя, записей 12\nинженер: очищено, записей 0\n` |
| dp-ex-041 | PASS | passed | `'': пусто\n'код': нет цифры\n'код-77': принят\n` | `'': пусто\n'код': нет цифры\n'код-77': принят\n` |
| dp-ex-042 | PASS | passed | `100: смотритель\n101: инженер\n50000: нужен совет станции\n` | `100: смотритель\n101: инженер\n50000: нужен совет станции\n` |
| dp-ex-043 | PASS | passed | `(4, 2), в истории 2\n` | `(4, 2), в истории 2\n` |
| dp-ex-044 | PASS | passed | `+а [а]\n+б [а,б]\n<  [а]\n<  []\n>  [а]\n` | `+а [а]\n+б [а,б]\n<  [а]\n<  []\n>  [а]\n` |
| dp-ex-045 | PASS | passed | `урон 7\n` | `урон 7\n` |
| dp-ex-046 | PASS | passed | `5 + 7 - 2 = 10\n100 +: выражение оборвано\n5 % 2: неизвестный знак %\n: выражение оборвано\n` | `5 + 7 - 2 = 10\n100 +: выражение оборвано\n5 % 2: неизвестный знак %\n: выражение оборвано\n` |
| dp-ex-047 | PASS | passed | `док шлюз трап склад \| шагов 4\n` | `док шлюз трап склад \| шагов 4\n` |
| dp-ex-048 | PASS | passed | `[страница 0]\nзапись 0а\nзапись 0б\n` | `[страница 0]\nзапись 0а\nзапись 0б\n` |
| dp-ex-049 | PASS | passed | `пусто: адрес '', отправить: False\nадрес: адрес 'док 7', отправить: True\nдоставка: адрес '', отправить: True\n` | `пусто: адрес '', отправить: False\nадрес: адрес 'док 7', отправить: True\nдоставка: адрес '', отправить: True\n` |
| dp-ex-050 | PASS | passed | `дым: шлюз False, лифт False, сирена True\nотбой: шлюз True, лифт True, сирена False\n` | `дым: шлюз False, лифт False, сирена True\nотбой: шлюз True, лифт True, сирена False\n` |
| dp-ex-051 | PASS | passed | `1: обход, связь\n2: обход, связь\n` | `1: обход, связь\n2: обход, связь\n` |
| dp-ex-052 | PASS | passed | `отмена: аб\nотмена: а\nосталось: а\n` | `отмена: аб\nотмена: а\nосталось: а\n` |
| dp-ex-053 | PASS | passed | `счёт 15\nсчёт 40\nрекорд 40\n` | `счёт 15\nсчёт 40\nрекорд 40\n` |
| dp-ex-054 | PASS | passed | `окно: 10\nокно видело обновлений: 1, подписчиков: 0\n` | `окно: 10\nокно видело обновлений: 1, подписчиков: 0\n` |
| dp-ex-055 | PASS | passed | `New -> Paid\nPaid -> Shipped\nShipped -> Returned\n` | `New -> Paid\nPaid -> Shipped\nShipped -> Returned\n` |
| dp-ex-056 | PASS | passed | `1: Locked\n2: Locked\n3: Blocked\n42: Blocked\nсброс: Locked\n42: Opened\n` | `1: Locked\n2: Locked\n3: Blocked\n42: Blocked\nсброс: Locked\n42: Opened\n` |
| dp-ex-057 | PASS | passed | `4 кг, Courier: 180\n4 кг, Drone: 150\n9 кг, Courier: 280\n9 кг, Drone: слишком тяжело\n` | `4 кг, Courier: 180\n4 кг, Drone: 150\n9 кг, Courier: 280\n9 кг, Drone: слишком тяжело\n` |
| dp-ex-058 | PASS | passed | `2 кг: самовывоз за 0\n10 кг: грузовик за 260\n` | `2 кг: самовывоз за 0\n10 кг: грузовик за 260\n` |
| dp-ex-059 | PASS | passed | `CsvImport: верных 2, сумма 10\nDashImport: верных 2, сумма 10\n` | `CsvImport: верных 2, сумма 10\nDashImport: верных 2, сумма 10\n` |
| dp-ex-060 | PASS | passed | `осматривается\nстреляет\nотдыхает\n--\nосматривается\nрёв!\nтопает\nотдыхает\n--\n` | `осматривается\nстреляет\nотдыхает\n--\nосматривается\nрёв!\nтопает\nотдыхает\n--\n` |
| dp-ex-061 | PASS | passed | `труб 20 м, клапанов 1\n` | `труб 20 м, клапанов 1\n` |
| dp-ex-062 | PASS | passed | `(2 + (3 * 4)) = 14\n` | `(2 + (3 * 4)) = 14\n` |
| dp-ex-063 | PASS | passed | `5: Доброй ночи\n6: Доброе утро\n12: Добрый день\n18: Доброй ночи\n` | `5: Доброй ночи\n6: Доброе утро\n12: Добрый день\n18: Доброй ночи\n` |
| dp-ex-064 | PASS | passed | `урон 0\nурон 12\nурон 4\n` | `урон 0\nурон 12\nурон 4\n` |
| dp-ex-065 | PASS | passed | `1: добавлен\n2: добавлен\nномер 1 занят\nгруз 2\nTrue False нет\n` | `1: добавлен\n2: добавлен\nномер 1 занят\nгруз 2\nTrue False нет\n` |
| dp-ex-066 | PASS | passed | `заказ 4, срок 2\nзаказ 1, срок 8\nконец списка\n` | `заказ 4, срок 2\nзаказ 1, срок 8\nконец списка\n` |
| dp-ex-067 | PASS | passed | `нет такого счёта\nА 100, Б 50, всего 150\n` | `нет такого счёта\nА 100, Б 50, всего 150\n` |
| dp-ex-068 | PASS | passed | `откат: запись 2\n[а, 1], [б, 2], [в, 3]\n` | `откат: запись 2\n[а, 1], [б, 2], [в, 3]\n` |
| dp-ex-069 | PASS | passed | `в витрине: фильтр, лампа\n` | `в витрине: фильтр, лампа\n` |
| dp-ex-070 | PASS | passed | `Ори: допущен\nКай: возраст 18–65, налёт от 10 часов\n` | `Ори: допущен\nКай: возраст 18–65, налёт от 10 часов\n` |
| dp-ex-071 | PASS | passed | `дым,дождь,груз\nдым,дождь,груз\nосталось: дождь,груз\n` | `дым,дождь,груз\nдым,дождь,груз\nосталось: дождь,груз\n` |
| dp-ex-072 | PASS | passed | `Кай 35, Ида 30\nпересчётов: 0\n` | `Кай 35, Ида 30\nпересчётов: 0\n` |
| dp-ex-073 | PASS | passed | `ящик: 300\nотказ: нет имени\nотказ: неверный вес\n` | `ящик: 300\nотказ: нет имени\nотказ: неверный вес\n` |
| dp-ex-074 | PASS | passed | `оплачено 300\nне число\nмест от 1 до 5\nсписаний: 1\n` | `оплачено 300\nне число\nмест от 1 до 5\nсписаний: 1\n` |
| dp-ex-075 | PASS | passed | `А1: консоль 'готово', веб 201\nА1: консоль 'занято', веб 409\nБ2: консоль 'готово', веб 201\n` | `А1: консоль 'готово', веб 201\nА1: консоль 'занято', веб 409\nБ2: консоль 'готово', веб 201\n` |
| dp-ex-076 | PASS | passed | `А1 для Ори: True\nА1 для Кай: False\nуведомления: Ори <- отсек А1 ваш\n` | `А1 для Ори: True\nА1 для Кай: False\nуведомления: Ори <- отсек А1 ваш\n` |
| dp-ex-077 | PASS | passed | `экипаж 3, топливо 80\nэкипаж 3, топливо 0\n` | `экипаж 3, топливо 80\nэкипаж 3, топливо 0\n` |
| dp-ex-078 | PASS | passed | `t=20: норма\np=700: норма\nt=21: норма\np=760: тревога\n` | `t=20: норма\np=700: норма\nt=21: норма\np=760: тревога\n` |
| dp-ex-079 | PASS | passed | `Добрый день, Ори\nзависимостей в конструкторе: 2\n` | `Добрый день, Ори\nзависимостей в конструкторе: 2\n` |
| dp-ex-080 | PASS | passed | `!тревога: дым\n!тревога: вода\n` | `!тревога: дым\n!тревога: вода\n` |
| dp-ex-081 | PASS | passed | `100 -> 120\n55 -> 66\nфабрики нет\n` | `100 -> 120\n55 -> 66\nфабрики нет\n` |
| dp-ex-082 | PASS | passed | `город: 60\nпорт: 50\nсувенир: 55\nлуна: 60\n` | `город: 60\nпорт: 50\nсувенир: 55\nлуна: 60\n` |
| dp-ex-083 | PASS | passed | `1 км, ночь False: 30\n1 км, ночь True: 45\n5 км, ночь True: 52\n9 км, ночь True: 94\nчасти: 63 и 94\n` | `1 км, ночь False: 30\n1 км, ночь True: 45\n5 км, ночь True: 52\n9 км, ночь True: 94\nчасти: 63 и 94\n` |
| dp-ex-084 | PASS | passed | `совпадают\n160\n` | `совпадают\n160\n` |
| dp-ex-085 | PASS | passed | `зелёный жёлтый красный зелёный \nпуть 7\n` | `зелёный жёлтый красный зелёный \nпуть 7\n` |
| dp-ex-086 | PASS | passed | `23C: 23, до десятков 20\n-5C: -5, до десятков -10\n` | `23C: 23, до десятков 20\n-5C: -5, до десятков -10\n` |
| dp-ex-087 | PASS | passed | `панель: сбой\nспутник: сбой\nрадио: ок\n` | `панель: сбой\nспутник: сбой\nрадио: ок\n` |
| dp-ex-088 | PASS | passed | `'': ArgumentException\nобращений: 1\n'дым': доставлено\nобращений: 4\n` | `'': ArgumentException\nобращений: 1\n'дым': доставлено\nобращений: 4\n` |
| dp-ex-089 | PASS | passed | `pay: True, Paid, возврат 0\ncancel: True, Cancelled, возврат 300\ncancel: False, Cancelled, возврат 300\n` | `pay: True, Paid, возврат 0\ncancel: True, Cancelled, возврат 300\ncancel: False, Cancelled, возврат 300\n` |
| dp-ex-090 | PASS | passed | `New: 1, 10\nPaid: 2, 150\nShipped: 0, 0\nCancelled: 1, 70\nвсего: 3, 160\n` | `New: 1, 10\nPaid: 2, 150\nShipped: 0, 0\nCancelled: 1, 70\nвсего: 3, 160\n` |
| gm-ex-001 | PASS | passed | `-1\n` | `-1\n` |
| gm-ex-002 | PASS | passed | `-1\n` | `-1\n` |
| gm-ex-003 | PASS | passed | `0.75\n` | `0.75\n` |
| gm-ex-004 | PASS | passed | `144\n` | `144\n` |
| gm-ex-005 | PASS | passed | `.#.#\n#.#.\n.#.#\n#.#.\n` | `.#.#\n#.#.\n.#.#\n#.#.\n` |
| gm-ex-006 | PASS | passed | `2\n` | `2\n` |
| gm-ex-007 | PASS | passed | `100\n` | `100\n` |
| gm-ex-008 | PASS | passed | `0.5\n` | `0.5\n` |
| gm-ex-009 | PASS | passed | `True\n` | `True\n` |
| gm-ex-010 | PASS | passed | `10:05\n` | `10:05\n` |
| gm-ex-011 | PASS | passed | `5.0\n` | `5.0\n` |
| gm-ex-012 | PASS | passed | `True\n` | `True\n` |
| gm-ex-013 | PASS | passed | `2 1\n` | `2 1\n` |
| gm-ex-014 | PASS | passed | `-1 -1\n` | `-1 -1\n` |
| gm-ex-015 | PASS | passed | `7.07 7.07\n` | `7.07 7.07\n` |
| gm-ex-016 | PASS | passed | `0.30 0.40\n` | `0.30 0.40\n` |
| gm-ex-017 | PASS | passed | `10\n` | `10\n` |
| gm-ex-018 | PASS | passed | `3\n` | `3\n` |
| gm-ex-019 | PASS | passed | `2\n` | `2\n` |
| gm-ex-020 | PASS | passed | `9.502\n` | `9.502\n` |
| gm-ex-021 | PASS | passed | `0.50 0.87\n` | `0.50 0.87\n` |
| gm-ex-022 | PASS | passed | `12.0 20.0\n9.0 21.7\n9.0 18.3\n` | `12.0 20.0\n9.0 21.7\n9.0 18.3\n` |
| gm-ex-023 | PASS | passed | `45\n` | `45\n` |
| gm-ex-024 | PASS | passed | `2\n` | `2\n` |
| gm-ex-025 | PASS | passed | `-1 3\n` | `-1 3\n` |
| gm-ex-026 | PASS | passed | `5.00 7.00\n` | `5.00 7.00\n` |
| gm-ex-027 | PASS | passed | `20\n` | `20\n` |
| gm-ex-028 | PASS | passed | `50.0\n` | `50.0\n` |
| gm-ex-029 | PASS | passed | `направо\n` | `направо\n` |
| gm-ex-030 | PASS | passed | `True\n` | `True\n` |
| gm-ex-031 | PASS | passed | `Монета взята\n` | `Монета взята\n` |
| gm-ex-032 | PASS | passed | `False\n` | `False\n` |
| gm-ex-033 | PASS | passed | `4.0 6.0\n` | `4.0 6.0\n` |
| gm-ex-034 | PASS | passed | `False\n` | `False\n` |
| gm-ex-035 | PASS | passed | `3 4\n` | `3 4\n` |
| gm-ex-036 | PASS | passed | `3 0\n` | `3 0\n` |
| gm-ex-037 | PASS | passed | `6.32\n` | `6.32\n` |
| gm-ex-038 | PASS | passed | `7\n` | `7\n` |
| gm-ex-039 | PASS | passed | `5\n` | `5\n` |
| gm-ex-040 | PASS | passed | `13.34\n` | `13.34\n` |
| gm-ex-041 | PASS | passed | `11\n` | `11\n` |
| gm-ex-042 | PASS | passed | `щука\n` | `щука\n` |
| gm-ex-043 | PASS | passed | `5.0\n` | `5.0\n` |
| gm-ex-044 | PASS | passed | `1.00\n` | `1.00\n` |
| gm-ex-045 | PASS | passed | `5.00 3.00\n` | `5.00 3.00\n` |
| gm-ex-046 | PASS | passed | `3 0\n` | `3 0\n` |
| gm-ex-047 | PASS | passed | `0.0 1.0 -2.0\n` | `0.0 1.0 -2.0\n` |
| gm-ex-048 | PASS | passed | `-0.9 0.5 0.0\n` | `-0.9 0.5 0.0\n` |
| gm-ex-901 | PASS | passed | `Направо 7\nДверь здесь\n` | `Направо 7\nДверь здесь\n` |
| gm-ex-902 | PASS | passed | `120\n` | `120\n` |
| gm-ex-903 | PASS | passed | `ряд 4, место 3\nряд 0, место 6\n` | `ряд 4, место 3\nряд 0, место 6\n` |
| gm-ex-904 | PASS | passed | `60\n` | `60\n` |
| gm-ex-905 | PASS | passed | `Сошлось\n` | `Сошлось\n` |
| gm-ex-906 | PASS | passed | `Прямо 5.0, по улицам 7\n` | `Прямо 5.0, по улицам 7\n` |
| gm-ex-907 | PASS | passed | `-3 6\n` | `-3 6\n` |
| gm-ex-908 | PASS | passed | `1.60 1.80\n` | `1.60 1.80\n` |
| gm-ex-909 | PASS | passed | `7\n` | `7\n` |
| gm-ex-910 | PASS | passed | `1.56\n` | `1.56\n` |
| gm-ex-911 | PASS | passed | `Высота 1.0, двери открыть\n` | `Высота 1.0, двери открыть\n` |
| gm-ex-912 | PASS | passed | `-175\n` | `-175\n` |
| gm-ex-913 | PASS | passed | `-30 -15 0 15 30\n` | `-30 -15 0 15 30\n` |
| gm-ex-914 | PASS | passed | `True\n` | `True\n` |
| gm-ex-915 | PASS | passed | `впереди слева\nразворот\n` | `впереди слева\nразворот\n` |
| gm-ex-916 | PASS | passed | `3 7\n` | `3 7\n` |
| gm-ex-917 | PASS | passed | `1\n` | `1\n` |
| gm-ex-918 | PASS | passed | `3.0 4.0\n` | `3.0 4.0\n` |
| gm-ex-919 | PASS | passed | `6.0 10.0\n` | `6.0 10.0\n` |
| gm-ex-920 | PASS | passed | `5.0 3.0\n` | `5.0 3.0\n` |
| gm-ex-921 | PASS | passed | `4 5 9\n` | `4 5 9\n` |
| gm-ex-922 | PASS | passed | `True\n` | `True\n` |
| gm-ex-923 | PASS | passed | `9.0 13.0\n` | `9.0 13.0\n` |
| gm-ex-924 | PASS | passed | `30\n` | `30\n` |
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
| jun-ex-042 | PASS | passed | `tea        50\ncocoa      90\nsoup      150\n` | `tea        50\ncocoa      90\nsoup      150\n` |
| jun-ex-043 | PASS | passed | `66.7\n` | `66.7\n` |
| jun-ex-044 | PASS | passed | `REN\nFREE\nSAM\n` | `REN\nFREE\nSAM\n` |
| jun-ex-045 | PASS | passed | `GO\nSLOW\nSTOP\n` | `GO\nSLOW\nSTOP\n` |
| jun-ex-046 | PASS | passed | `Aster. Night Maps, 1987\n` | `Aster. Night Maps, 1987\n` |
| jun-ex-047 | PASS | passed | `#####\n#...#\n#####\n` | `#####\n#...#\n#####\n` |
| jun-ex-048 | PASS | passed | `3\n` | `3\n` |
| jun-ex-049 | PASS | passed | `0 2\n2 0\n` | `0 2\n2 0\n` |
| jun-ex-050 | PASS | passed | `1\n3\n7\n` | `1\n3\n7\n` |
| jun-ex-051 | PASS | passed | `tunnel\nbridge\nstation\n` | `tunnel\nbridge\nstation\n` |
| jun-ex-052 | PASS | passed | `lamp\nbooks\n1\n` | `lamp\nbooks\n1\n` |
| jun-ex-053 | PASS | passed | `SAVED 40\nBAD RESERVE\nSAVED 0\n` | `SAVED 40\nBAD RESERVE\nSAVED 0\n` |
| jun-ex-054 | PASS | passed | `pump: 3\nlamp: 2\ngate: 1\n` | `pump: 3\nlamp: 2\ngate: 1\n` |
| jun-ex-055 | PASS | passed | `Bakery\nHill\n` | `Bakery\nHill\n` |
| jun-ex-056 | PASS | passed | `08.01.2027\n` | `08.01.2027\n` |
| jun-ex-057 | PASS | passed | `165\n` | `165\n` |
| jun-ex-058 | PASS | passed | `LATE 8\nOK 8\nBAD\n` | `LATE 8\nOK 8\nBAD\n` |
| asp-ex-001 | PASS | passed | `GET /time\n200 OK\n06:40\n` | `GET /time\n200 OK\n06:40\n` |
| asp-ex-002 | PASS | passed | `GET /station\n200 OK\n{"name":"Полярная","tracks":4}\n` | `GET /station\n200 OK\n{"name":"Полярная","tracks":4}\n` |
| asp-ex-003 | PASS | passed | `GET /trains/7\n200 OK\nПоезд 7\n\nGET /trains/12\n200 OK\nПоезд 12\n` | `GET /trains/7\n200 OK\nПоезд 7\n\nGET /trains/12\n200 OK\nПоезд 12\n` |
| asp-ex-004 | PASS | passed | `GET /trains/7/cars/3\n200 OK\nПоезд 7, вагон 3\n\nGET /trains/7/cars/0\n404 Not Found\n` | `GET /trains/7/cars/3\n200 OK\nПоезд 7, вагон 3\n\nGET /trains/7/cars/0\n404 Not Found\n` |
| asp-ex-005 | PASS | passed | `GET /tickets?to=Маяк\n200 OK\nБилетов: 1, куда: Маяк\n\nGET /tickets?to=Порт&count=4\n200 OK\nБилетов: 4, куда: Порт\n` | `GET /tickets?to=Маяк\n200 OK\nБилетов: 1, куда: Маяк\n\nGET /tickets?to=Порт&count=4\n200 OK\nБилетов: 4, куда: Порт\n` |
| asp-ex-006 | PASS | passed | `POST /repairs\n200 OK\nНасос x2: 300\n` | `POST /repairs\n200 OK\nНасос x2: 300\n` |
| asp-ex-007 | PASS | passed | `GET /books/1\n200 OK\n"Лоция"\n\nGET /books/5\n404 Not Found\n` | `GET /books/1\n200 OK\n"Лоция"\n\nGET /books/5\n404 Not Found\n` |
| asp-ex-008 | PASS | passed | `DELETE /loans/1\n204 No Content\n\nDELETE /loans/1\n404 Not Found\n` | `DELETE /loans/1\n204 No Content\n\nDELETE /loans/1\n404 Not Found\n` |
| asp-ex-009 | PASS | passed | `PUT /menu/2\n204 No Content\n\nGET /menu/2\n200 OK\n{"name":"Какао","price":65}\n` | `PUT /menu/2\n204 No Content\n\nGET /menu/2\n200 OK\n{"name":"Какао","price":65}\n` |
| asp-ex-010 | PASS | passed | `POST /tables\n201 Created\nLocation: /tables/2\n{"id":2,"seats":4}\n\nGET /tables\n200 OK\n[{"id":1,"seats":2},{"id":2,"seats":4}]\n` | `POST /tables\n201 Created\nLocation: /tables/2\n{"id":2,"seats":4}\n\nGET /tables\n200 OK\n[{"id":1,"seats":2},{"id":2,"seats":4}]\n` |
| asp-ex-011 | PASS | passed | `GET /a\nЗапрос 1: /a\n200 OK\nA\n\nGET /b\nЗапрос 2: /b\n200 OK\nB\n` | `GET /a\nЗапрос 1: /a\n200 OK\nA\n\nGET /b\nЗапрос 2: /b\n200 OK\nB\n` |
| asp-ex-012 | PASS | passed | `GET /trains\n503 Service Unavailable\nЗакрыто на осмотр\n` | `GET /trains\n503 Service Unavailable\nЗакрыто на осмотр\n` |
| asp-ex-013 | PASS | passed | `GET /clock\n200 OK\n06:40\n` | `GET /clock\n200 OK\n06:40\n` |
| asp-ex-014 | PASS | passed | `GET /total/tea?count=2\n200 OK\n60\n` | `GET /total/tea?count=2\n200 OK\n60\n` |
| asp-ex-015 | PASS | passed | `GET /\n200 OK\nГость номер 1\n\nGET /\n200 OK\nГость номер 2\n` | `GET /\n200 OK\nГость номер 1\n\nGET /\n200 OK\nГость номер 2\n` |
| asp-ex-016 | PASS | passed | `GET /hello\n200 OK\nПривет, Мира!\n\nGET /hello\n200 OK\nПривет, Кай!\n` | `GET /hello\n200 OK\nПривет, Мира!\n\nGET /hello\n200 OK\nПривет, Кай!\n` |
| asp-ex-017 | PASS | passed | `GET /\n200 OK\nПолярная\n` | `GET /\n200 OK\nПолярная\n` |
| asp-ex-018 | PASS | passed | `GET /price/2\n200 OK\n60\n` | `GET /price/2\n200 OK\n60\n` |
| asp-ex-019 | PASS | passed | `POST /doors/5/open\ninfo: Дверь 5 открыта\n204 No Content\n` | `POST /doors/5/open\ninfo: Дверь 5 открыта\n204 No Content\n` |
| asp-ex-020 | PASS | passed | `POST /pressure/4\ninfo: Давление 4\n200 OK\nok\n\nPOST /pressure/8\nwarn: Давление растёт: 8\n200 OK\nok\n` | `POST /pressure/4\ninfo: Давление 4\n200 OK\nok\n\nPOST /pressure/8\nwarn: Давление растёт: 8\n200 OK\nok\n` |
| asp-ex-021 | PASS | passed | `GET /api/lamps\n200 OK\n40 ламп\n\nGET /api/lamps/3\n200 OK\nЛампа 3\n` | `GET /api/lamps\n200 OK\n40 ламп\n\nGET /api/lamps/3\n200 OK\nЛампа 3\n` |
| asp-ex-022 | PASS | passed | `GET /archive/maps\n403 Forbidden\n\nGET /hours\n200 OK\nС девяти\n` | `GET /archive/maps\n403 Forbidden\n\nGET /hours\n200 OK\nС девяти\n` |
| asp-ex-023 | PASS | passed | `GET /crew\n200 OK\n[{"name":"Рен","job":"механик"},{"name":"Сэм","job":"бариста"}]\n` | `GET /crew\n200 OK\n[{"name":"Рен","job":"механик"},{"name":"Сэм","job":"бариста"}]\n` |
| asp-ex-024 | PASS | passed | `POST /wallets\n200 OK\n{"owner":"Хитрец","balance":0}\n` | `POST /wallets\n200 OK\n{"owner":"Хитрец","balance":0}\n` |
| asp-ex-025 | PASS | passed | `POST /bookings\n200 OK\nМира: мест 2\n\nPOST /bookings\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["The Name field is required."],"Seats":["The field Seats must be between 1 and 8."]},"traceId":"request-2"}\n` | `POST /bookings\n200 OK\nМира: мест 2\n\nPOST /bookings\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["The Name field is required."],"Seats":["The field Seats must be between 1 and 8."]},"traceId":"request-2"}\n` |
| asp-ex-026 | PASS | passed | `POST /shifts\n200 OK\nСмена 9:00 до 18:00\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"End":["Конец раньше начала"]},"traceId":"request-2"}\n` | `POST /shifts\n200 OK\nСмена 9:00 до 18:00\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"End":["Конец раньше начала"]},"traceId":"request-2"}\n` |
| asp-ex-027 | PASS | passed | `GET /board\nfail: InvalidOperationException: Кабель 7 перегрызен\n500 Internal Server Error\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.1","title":"An error occurred while processing your request.","status":500,"traceId":"request-1"}\n` | `GET /board\nfail: InvalidOperationException: Кабель 7 перегрызен\n500 Internal Server Error\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.1","title":"An error occurred while processing your request.","status":500,"traceId":"request-1"}\n` |
| asp-ex-028 | PASS | passed | `POST /cargo/80\n200 OK\nПогружено\n\nPOST /cargo/250\n422 Unprocessable Entity\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc4918#section-11.2","title":"Слишком тяжело","status":422,"detail":"Можно до 100 кг, а пришло 250"}\n` | `POST /cargo/80\n200 OK\nПогружено\n\nPOST /cargo/250\n422 Unprocessable Entity\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc4918#section-11.2","title":"Слишком тяжело","status":422,"detail":"Можно до 100 кг, а пришло 250"}\n` |
| asp-ex-029 | PASS | passed | `GET /trains\n200 OK\n[11,12,13]\n\nGET /trains?page=2\n200 OK\n[14,15,16]\n` | `GET /trains\n200 OK\n[11,12,13]\n\nGET /trains?page=2\n200 OK\n[14,15,16]\n` |
| asp-ex-030 | PASS | passed | `GET /parts?max=100\n200 OK\n[{"id":1,"name":"Болт","price":40},{"id":3,"name":"Гайка","price":40},{"id":4,"name":"Лампа","price":100}]\n` | `GET /parts?max=100\n200 OK\n[{"id":1,"name":"Болт","price":40},{"id":3,"name":"Гайка","price":40},{"id":4,"name":"Лампа","price":100}]\n` |
| asp-ex-031 | PASS | passed | `GET /people/Кай/Волков\n200 OK\n{"name":"Кай Волков","first":"Кай","last":"Волков"}\n` | `GET /people/Кай/Волков\n200 OK\n{"name":"Кай Волков","first":"Кай","last":"Волков"}\n` |
| asp-ex-032 | PASS | passed | `GET /v1/price/4\n200 OK\n{"price":45}\n\nGET /v2/price/4\n200 OK\n{"amount":4550,"currency":"RUB"}\n` | `GET /v1/price/4\n200 OK\n{"price":45}\n\nGET /v2/price/4\n200 OK\n{"amount":4550,"currency":"RUB"}\n` |
| asp-ex-033 | PASS | passed | `GET /pumps\n200 OK\n3 насоса\n\nGET /pumps/2\n200 OK\nНасос 2\n` | `GET /pumps\n200 OK\n3 насоса\n\nGET /pumps/2\n200 OK\nНасос 2\n` |
| asp-ex-034 | PASS | passed | `POST /visits\n200 OK\nВизит 1\n\nPOST /visits\n200 OK\nВизит 2\n` | `POST /visits\n200 OK\nВизит 1\n\nPOST /visits\n200 OK\nВизит 2\n` |
| asp-ex-035 | PASS | passed | `GET /reports/1\n200 OK\nНасос гудит\n\nGET /reports/7\n404 Not Found\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}\n` | `GET /reports/1\n200 OK\nНасос гудит\n\nGET /reports/7\n404 Not Found\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}\n` |
| asp-ex-036 | PASS | passed | `POST /shifts\n200 OK\nВера: 8 ч\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["Нужно имя"],"Hours":["От 1 до 12 часов"]},"traceId":"request-2"}\n` | `POST /shifts\n200 OK\nВера: 8 ч\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["Нужно имя"],"Hours":["От 1 до 12 часов"]},"traceId":"request-2"}\n` |
| asp-ex-037 | PASS | passed | `GET /trains\n200 OK\nX-Served-By: North\nСевер, Юг\n` | `GET /trains\n200 OK\nX-Served-By: North\nСевер, Юг\n` |
| asp-ex-038 | PASS | passed | `GET /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-1"}\n\nPOST /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-2"}\n` | `GET /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-1"}\n\nPOST /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-2"}\n` |
| asp-ex-039 | PASS | passed | `GET /archive\n401 Unauthorized\nWWW-Authenticate: Bearer\n\nGET /\n200 OK\nОткрыто\n` | `GET /archive\n401 Unauthorized\nWWW-Authenticate: Bearer\n\nGET /\n200 OK\nОткрыто\n` |
| asp-ex-040 | PASS | passed | `POST /login?name=Мира\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nPOST /notes?text=проверить насос&author=Кай\n200 OK\nМира: проверить насос\n` | `POST /login?name=Мира\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nPOST /notes?text=проверить насос&author=Кай\n200 OK\nМира: проверить насос\n` |
| asp-ex-041 | PASS | passed | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n` | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n` |
| asp-ex-042 | PASS | passed | `POST /login?name=kai\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nPOST /logout\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; samesite=lax; httponly\n\nGET /me\n401 Unauthorized\nLocation: http://localhost/Account/Login?ReturnUrl=%2Fme\n` | `POST /login?name=kai\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nPOST /logout\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; samesite=lax; httponly\n\nGET /me\n401 Unauthorized\nLocation: http://localhost/Account/Login?ReturnUrl=%2Fme\n` |
| asp-ex-043 | PASS | passed | `GET /read?token=e30.eyJzdWIiOiJ2ZXJhIn0.x\n200 OK\n{"sub":"vera"}\n` | `GET /read?token=e30.eyJzdWIiOiJ2ZXJhIn0.x\n200 OK\n{"sub":"vera"}\n` |
| asp-ex-044 | PASS | passed | `GET /enter?pass=kai:900\n200 OK\nkai\n\nGET /enter?pass=kai:800\n401 Unauthorized\n` | `GET /enter?pass=kai:900\n200 OK\nkai\n\nGET /enter?pass=kai:800\n401 Unauthorized\n` |
| asp-ex-045 | PASS | passed | `POST /login?role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /safe\n403 Forbidden\n` | `POST /login?role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /safe\n403 Forbidden\n` |
| asp-ex-046 | PASS | passed | `POST /login?name=kai\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /letters/1\n404 Not Found\n` | `POST /login?name=kai\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /letters/1\n404 Not Found\n` |
| asp-ex-047 | PASS | passed | `GET /menu\n200 OK\nAccess-Control-Allow-Origin: https://app.horizon.example\nЧай, какао\n` | `GET /menu\n200 OK\nAccess-Control-Allow-Origin: https://app.horizon.example\nЧай, какао\n` |
| asp-ex-048 | PASS | passed | `OPTIONS /lamps/3\n204 No Content\nAccess-Control-Allow-Origin: https://horizon.example\nAccess-Control-Allow-Methods: PUT\n\nPUT /lamps/3\n200 OK\nAccess-Control-Allow-Origin: https://horizon.example\nЛампа 3 горит\n` | `OPTIONS /lamps/3\n204 No Content\nAccess-Control-Allow-Origin: https://horizon.example\nAccess-Control-Allow-Methods: PUT\n\nPUT /lamps/3\n200 OK\nAccess-Control-Allow-Origin: https://horizon.example\nЛампа 3 горит\n` |
| asp-ex-049 | PASS | passed | `GET /routes/3\nсчитаю 3\n200 OK\nМаршрут 3: 36 минут\n\nGET /routes/3\n200 OK\nМаршрут 3: 36 минут\n` | `GET /routes/3\nсчитаю 3\n200 OK\nМаршрут 3: 36 минут\n\nGET /routes/3\n200 OK\nМаршрут 3: 36 минут\n` |
| asp-ex-050 | PASS | passed | `GET /menu\n200 OK\ntea\n\nPOST /menu/cocoa\n204 No Content\n\nGET /menu\n200 OK\ntea, cocoa\n` | `GET /menu\n200 OK\ntea\n\nPOST /menu/cocoa\n204 No Content\n\nGET /menu\n200 OK\ntea, cocoa\n` |
| asp-ex-051 | PASS | passed | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n429 Too Many Requests\n` | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n429 Too Many Requests\n` |
| asp-ex-052 | PASS | passed | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\nRetry-After: 60\nЛифт понял, жди\n` | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\nRetry-After: 60\nЛифт понял, жди\n` |
| asp-ex-053 | PASS | passed | `POST /prints/map\n202 Accepted\nLocation: /prints\n\nGET /prints\n200 OK\n["map напечатан"]\n` | `POST /prints/map\n202 Accepted\nLocation: /prints\n\nGET /prints\n200 OK\n["map напечатан"]\n` |
| asp-ex-054 | PASS | passed | `POST /letters/bad\nwarn: Пропущено: bad\n202 Accepted\n\nPOST /letters/hello\ninfo: Отправлено: hello\n202 Accepted\n` | `POST /letters/bad\nwarn: Пропущено: bad\n202 Accepted\n\nPOST /letters/hello\ninfo: Отправлено: hello\n202 Accepted\n` |
| asp-ex-055 | PASS | passed | `GET /weather\n200 OK\nПогоды нет, зато есть какао\n` | `GET /weather\n200 OK\nПогоды нет, зато есть какао\n` |
| asp-ex-056 | PASS | passed | `GET /way/port/north\n200 OK\nкарта для http://maps.example/routes/port/north\n` | `GET /way/port/north\n200 OK\nкарта для http://maps.example/routes/port/north\n` |
| asp-ex-057 | PASS | passed | `POST /found/зонт\n204 No Content\n\nGET /found\n200 OK\n[{"id":1,"name":"зонт"}]\n` | `POST /found/зонт\n204 No Content\n\nGET /found\n200 OK\n[{"id":1,"name":"зонт"}]\n` |
| asp-ex-058 | PASS | passed | `POST /trains\n201 Created\nLocation: /trains/1\n{"id":1,"name":"Синица","seats":60}\n` | `POST /trains\n201 Created\nLocation: /trains/1\n{"id":1,"name":"Синица","seats":60}\n` |
| asp-ex-059 | PASS | passed | `GET /tickets?max=100\n200 OK\n["Порт","Маяк"]\n` | `GET /tickets?max=100\n200 OK\n["Порт","Маяк"]\n` |
| asp-ex-060 | PASS | passed | `GET /trains?city=Порт\n200 OK\n["Синица","Сова"]\n\nGET /trains?city=Порт&minSeats=50\n200 OK\n["Синица"]\n\nGET /trains\n200 OK\n["Синица","Сова","Чайка"]\n` | `GET /trains?city=Порт\n200 OK\n["Синица","Сова"]\n\nGET /trains?city=Порт&minSeats=50\n200 OK\n["Синица"]\n\nGET /trains\n200 OK\n["Синица","Сова","Чайка"]\n` |
| asp-ex-061 | PASS | passed | `DELETE /menu/2\n204 No Content\n\nGET /menu\n200 OK\n["какао"]\n` | `DELETE /menu/2\n204 No Content\n\nGET /menu\n200 OK\n["какао"]\n` |
| asp-ex-062 | PASS | passed | `POST /sale/10\n200 OK\n2\n\nGET /menu\n200 OK\n["какао: 30","суп: 72","пирог: 90"]\n` | `POST /sale/10\n200 OK\n2\n\nGET /menu\n200 OK\n["какао: 30","суп: 72","пирог: 90"]\n` |
| asp-ex-063 | PASS | passed | `GET /trains/1\n200 OK\n{"name":"Синица","seats":[40,20]}\n` | `GET /trains/1\n200 OK\n{"name":"Синица","seats":[40,20]}\n` |
| asp-ex-064 | PASS | passed | `POST /lines/1/stops\n201 Created\nLocation: /stops/1\n\nGET /lines\n200 OK\n[{"name":"Красная","stops":["Порт"]},{"name":"Синяя","stops":[]}]\n` | `POST /lines/1/stops\n201 Created\nLocation: /stops/1\n\nGET /lines\n200 OK\n[{"name":"Красная","stops":["Порт"]},{"name":"Синяя","stops":[]}]\n` |
| asp-ex-065 | PASS | passed | `GET /board\nЗапросов к базе: 1\n200 OK\n["Синица: 2","Сова: 1"]\n` | `GET /board\nЗапросов к базе: 1\n200 OK\n["Синица: 2","Сова: 1"]\n` |
| asp-ex-066 | PASS | passed | `GET /names?ids=1&ids=3\n200 OK\n{"1":"Зоя","3":"Лада"}\n` | `GET /names?ids=1&ids=3\n200 OK\n{"1":"Зоя","3":"Лада"}\n` |
| asp-ex-067 | PASS | passed | `POST /tickets/7A\n204 No Content\n\nPOST /tickets/7A\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Место занято"\n` | `POST /tickets/7A\n204 No Content\n\nPOST /tickets/7A\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Место занято"\n` |
| asp-ex-068 | PASS | passed | `POST /trains/Синица/Repair\n204 No Content\n\nGET /raw\n200 OK\n["Синица: Repair"]\n` | `POST /trains/Синица/Repair\n204 No Content\n\nGET /raw\n200 OK\n["Синица: Repair"]\n` |
| asp-ex-069 | PASS | passed | `POST /migrate\n200 OK\n["20270110090000_CreateParts"]\n` | `POST /migrate\n200 OK\n["20270110090000_CreateParts"]\n` |
| asp-ex-070 | PASS | passed | `POST /to/UniqueName\n204 No Content\n\nGET /indexes\n200 OK\n["IX_Trains_Name, уникальный: 1"]\n` | `POST /to/UniqueName\n204 No Content\n\nGET /indexes\n200 OK\n["IX_Trains_Name, уникальный: 1"]\n` |
| asp-ex-071 | PASS | passed | `POST /cups/take\n204 No Content\n\nPOST /cups/take\n409 Conflict\n"Кружек нет"\n\nGET /cups\n200 OK\n0\n` | `POST /cups/take\n204 No Content\n\nPOST /cups/take\n409 Conflict\n"Кружек нет"\n\nGET /cups\n200 OK\n0\n` |
| asp-ex-072 | PASS | passed | `POST /pour?from=1&to=2&amount=20\n409 Conflict\n"Столько не нальёшь"\n\nGET /flasks\n200 OK\n[8,1]\n` | `POST /pour?from=1&to=2&amount=20\n409 Conflict\n"Столько не нальёшь"\n\nGET /flasks\n200 OK\n[8,1]\n` |
| asp-ex-073 | PASS | passed | `GET /desk?age=12\n200 OK\nКасса: 40\n\nGET /app?age=12\n200 OK\nПриложение: 40\n` | `GET /desk?age=12\n200 OK\nКасса: 40\n\nGET /app?age=12\n200 OK\nПриложение: 40\n` |
| asp-ex-074 | PASS | passed | `POST /trips/1/book\n204 No Content\n\nPOST /trips/1/book\n409 Conflict\n"Мест нет"\n` | `POST /trips/1/book\n204 No Content\n\nPOST /trips/1/book\n409 Conflict\n"Мест нет"\n` |
| asp-ex-901 | PASS | passed | `GET /north\n200 OK\nСевер: путь 2\n\nGET /south\n200 OK\nЮг: путь 5\n` | `GET /north\n200 OK\nСевер: путь 2\n\nGET /south\n200 OK\nЮг: путь 5\n` |
| asp-ex-902 | PASS | passed | `GET /doors/5\n200 OK\nСлужебная дверь 5\n\nGET /doors/north\n200 OK\nЗал: north\n` | `GET /doors/5\n200 OK\nСлужебная дверь 5\n\nGET /doors/north\n200 OK\nЗал: north\n` |
| asp-ex-903 | PASS | passed | `POST /messages/4\n200 OK\n[4] Маяк: туман\n` | `POST /messages/4\n200 OK\n[4] Маяк: туман\n` |
| asp-ex-904 | PASS | passed | `POST /cards\n201 Created\nLocation: /cards/3\n{"id":3,"name":"Кай"}\n\nPOST /cards\n409 Conflict\n` | `POST /cards\n201 Created\nLocation: /cards/3\n{"id":3,"name":"Кай"}\n\nPOST /cards\n409 Conflict\n` |
| asp-ex-905 | PASS | passed | `POST /menu\n201 Created\nLocation: /menu/soup\n{"name":"soup","price":45}\n\nGET /menu\n200 OK\n[{"name":"tea","price":30},{"name":"soup","price":45},{"name":"cocoa","price":60}]\n` | `POST /menu\n201 Created\nLocation: /menu/soup\n{"name":"soup","price":45}\n\nGET /menu\n200 OK\n[{"name":"tea","price":30},{"name":"soup","price":45},{"name":"cocoa","price":60}]\n` |
| asp-ex-906 | PASS | passed | `GET /depot\nвход\nвыход: 200\n200 OK\nПроходи\n\nGET /depot\nвход\nвыход: 401\n401 Unauthorized\n` | `GET /depot\nвход\nвыход: 200\n200 OK\nПроходи\n\nGET /depot\nвход\nвыход: 401\n401 Unauthorized\n` |
| asp-ex-907 | PASS | passed | `GET /weather\n200 OK\nСпутник: ясно\n` | `GET /weather\n200 OK\nСпутник: ясно\n` |
| asp-ex-908 | PASS | passed | `GET /visit\n200 OK\nчайник 1, чашка 1 1, салфетки 1 2\n\nGET /visit\n200 OK\nчайник 1, чашка 2 2, салфетки 3 4\n` | `GET /visit\n200 OK\nчайник 1, чашка 1 1, салфетки 1 2\n\nGET /visit\n200 OK\nчайник 1, чашка 2 2, салфетки 3 4\n` |
| asp-ex-909 | PASS | passed | `GET /load/70\n200 OK\nДержим 70 из 80\n\nGET /load/95\n400 Bad Request\n"Перегрузка: 95 из 80"\n` | `GET /load/70\n200 OK\nДержим 70 из 80\n\nGET /load/95\n400 Bad Request\n"Перегрузка: 95 из 80"\n` |
| asp-ex-910 | PASS | passed | `GET /ok\n200 OK\nok\n\nGET /busy\nfail: GET /busy: 503\n503 Service Unavailable\n` | `GET /ok\n200 OK\nok\n\nGET /busy\nfail: GET /busy: 503\n503 Service Unavailable\n` |
| asp-ex-911 | PASS | passed | `GET /shelves/12\n200 OK\nПолка 12\n\nGET /shelves/13\n404 Not Found\n` | `GET /shelves/12\n200 OK\nПолка 12\n\nGET /shelves/13\n404 Not Found\n` |
| asp-ex-912 | PASS | passed | `GET /public\n200 OK\n[{"name":"kai","deck":3},{"name":"iona","deck":1}]\n\nGET /service/iona\n200 OK\n{"name":"iona","phone":"555-02"}\n` | `GET /public\n200 OK\n[{"name":"kai","deck":3},{"name":"iona","deck":1}]\n\nGET /service/iona\n200 OK\n{"name":"iona","phone":"555-02"}\n` |
| asp-ex-913 | PASS | passed | `POST /requests\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Count":["The field Count must be between 1 and 50."]},"traceId":"request-1"}\n\nPOST /requests\n200 OK\nВыдано: 2\n` | `POST /requests\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Count":["The field Count must be between 1 and 50."]},"traceId":"request-1"}\n\nPOST /requests\n200 OK\nВыдано: 2\n` |
| asp-ex-914 | PASS | passed | `GET /tickets/9\n404 Not Found\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Не нашли","status":404,"traceId":"request-1"}\n\nGET /tickets/1\n200 OK\nОкно, вагон 3\n` | `GET /tickets/9\n404 Not Found\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Не нашли","status":404,"traceId":"request-1"}\n\nGET /tickets/1\n200 OK\nОкно, вагон 3\n` |
| asp-ex-915 | PASS | passed | `GET /books?search=суп\n200 OK\n{"items":["Большой суп","Суп за час"],"total":3}\n\nGET /books?search=суп&page=2\n200 OK\n{"items":["Суп на неделю"],"total":3}\n` | `GET /books?search=суп\n200 OK\n{"items":["Большой суп","Суп за час"],"total":3}\n\nGET /books?search=суп&page=2\n200 OK\n{"items":["Суп на неделю"],"total":3}\n` |
| asp-ex-916 | PASS | passed | `GET /v1/exit\n200 OK\nX-Sunset: 2027-06-01\nВыход\n\nGET /v2/exit\n200 OK\nК поездам\n` | `GET /v1/exit\n200 OK\nX-Sunset: 2027-06-01\nВыход\n\nGET /v2/exit\n200 OK\nК поездам\n` |
| asp-ex-917 | PASS | passed | `POST /lights/hall/on\n204 No Content\n\nGET /lights/hall\n200 OK\nhall: горит\n` | `POST /lights/hall/on\n204 No Content\n\nGET /lights/hall\n200 OK\nhall: горит\n` |
| asp-ex-918 | PASS | passed | `POST /reports\n201 Created\nLocation: http://localhost/reports/5\n{"id":5,"text":"Срочно"}\n\nGET /reports/5\n200 OK\n{"id":5,"text":"Срочно"}\n` | `POST /reports\n201 Created\nLocation: http://localhost/reports/5\n{"id":5,"text":"Срочно"}\n\nGET /reports/5\n200 OK\n{"id":5,"text":"Срочно"}\n` |
| asp-ex-919 | PASS | passed | `GET /forecast/port\nстарт 1\nфиниш 1\n200 OK\nport: ясно\n` | `GET /forecast/port\nстарт 1\nфиниш 1\n200 OK\nport: ясно\n` |
| asp-ex-920 | PASS | passed | `GET /hello\n200 OK\nПривет\n\nGET /pipes\n401 Unauthorized\nWWW-Authenticate: Bearer\n` | `GET /hello\n200 OK\nПривет\n\nGET /pipes\n401 Unauthorized\nWWW-Authenticate: Bearer\n` |
| asp-ex-921 | PASS | passed | `POST /register\n204 No Content\n\nPOST /login\n204 No Content\n\nGET /leak\n200 OK\nОдни каракули\n` | `POST /register\n204 No Content\n\nPOST /login\n204 No Content\n\nGET /leak\n200 OK\nОдни каракули\n` |
| asp-ex-922 | PASS | passed | `GET /enter?pass=chief.o\n401 Unauthorized\n\nPOST /pass/vera\n200 OK\n{"pass":"vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4","signature":"b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4"}\n\nGET /enter?pass=vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4\n200 OK\nПроходи, vera\n` | `GET /enter?pass=chief.o\n401 Unauthorized\n\nPOST /pass/vera\n200 OK\n{"pass":"vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4","signature":"b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4"}\n\nGET /enter?pass=vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4\n200 OK\nПроходи, vera\n` |
| asp-ex-923 | PASS | passed | `POST /login?name=kai&role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nDELETE /requests/1\n404 Not Found\n\nDELETE /requests/2\n204 No Content\n` | `POST /login?name=kai&role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nDELETE /requests/1\n404 Not Found\n\nDELETE /requests/2\n204 No Content\n` |
| asp-ex-924 | PASS | passed | `GET /weather\n200 OK\nAccess-Control-Allow-Origin: *\nясно\n\nDELETE /alarms/1\n204 No Content\n` | `GET /weather\n200 OK\nAccess-Control-Allow-Origin: *\nясно\n\nDELETE /alarms/1\n204 No Content\n` |
| asp-ex-925 | PASS | passed | `GET /board?lang=ru\n200 OK\nru: сварено 1\n\nGET /board?lang=ru\n200 OK\nru: сварено 1\n` | `GET /board?lang=ru\n200 OK\nru: сварено 1\n\nGET /board?lang=ru\n200 OK\nru: сварено 1\n` |
| asp-ex-926 | PASS | passed | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\n\nPOST /lift\n200 OK\nЕду\n` | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\n\nPOST /lift\n200 OK\nЕду\n` |
| asp-ex-927 | PASS | passed | `POST /repairs/kettle\n202 Accepted\nLocation: /repairs/kettle\n\nGET /repairs/kettle\n200 OK\nготово\n` | `POST /repairs/kettle\n202 Accepted\nLocation: /repairs/kettle\n\nGET /repairs/kettle\n200 OK\nготово\n` |
| asp-ex-928 | PASS | passed | `GET /weather\nwarn: Попытка 1 не удалась\nwarn: Попытка 2 не удалась\n200 OK\nясно\n` | `GET /weather\nwarn: Попытка 1 не удалась\nwarn: Попытка 2 не удалась\n200 OK\nясно\n` |
| asp-ex-929 | PASS | passed | `POST /parts\n201 Created\nLocation: /parts/1\n{"id":1,"name":"болт","count":40}\n\nGET /parts/1\n200 OK\n{"id":1,"name":"болт","count":40}\n\nGET /parts/2\n404 Not Found\n` | `POST /parts\n201 Created\nLocation: /parts/1\n{"id":1,"name":"болт","count":40}\n\nGET /parts/1\n200 OK\n{"id":1,"name":"болт","count":40}\n\nGET /parts/2\n404 Not Found\n` |
| asp-ex-930 | PASS | passed | `GET /cards?day=вторник&page=1\n200 OK\n{"total":3,"items":[{"title":"Маяк","pages":9},{"title":"Билет","pages":2}]}\n` | `GET /cards?day=вторник&page=1\n200 OK\n{"total":3,"items":[{"title":"Маяк","pages":9},{"title":"Билет","pages":2}]}\n` |
| asp-ex-931 | PASS | passed | `PATCH /menu/1\n200 OK\n{"id":1,"name":"какао","price":35}\n\nGET /menu\n200 OK\n[{"id":1,"name":"какао","price":35},{"id":2,"name":"суп","price":70}]\n` | `PATCH /menu/1\n200 OK\n{"id":1,"name":"какао","price":35}\n\nGET /menu\n200 OK\n[{"id":1,"name":"какао","price":35},{"id":2,"name":"суп","price":70}]\n` |
| asp-ex-932 | PASS | passed | `GET /board\n200 OK\n[{"name":"Красная","count":1,"first":"Порт"},{"name":"Синяя","count":2,"first":"Депо"},{"name":"Старая","count":0,"first":null}]\n` | `GET /board\n200 OK\n[{"name":"Красная","count":1,"first":"Порт"},{"name":"Синяя","count":2,"first":"Депо"},{"name":"Старая","count":0,"first":null}]\n` |
| asp-ex-933 | PASS | passed | `GET /summary\nЗапросов к базе: 1\n200 OK\n[{"name":"Маяк","guests":2,"bags":5},{"name":"Порт","guests":1,"bags":1}]\n` | `GET /summary\nЗапросов к базе: 1\n200 OK\n[{"name":"Маяк","guests":2,"bags":5},{"name":"Порт","guests":1,"bags":1}]\n` |
| asp-ex-934 | PASS | passed | `POST /keys/7\n204 No Content\n\nPOST /keys/7\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Такого ключа быть не может"\n\nGET /keys\n200 OK\n[7]\n` | `POST /keys/7\n204 No Content\n\nPOST /keys/7\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Такого ключа быть не может"\n\nGET /keys\n200 OK\n[7]\n` |
| asp-ex-935 | PASS | passed | `POST /migrate\n204 No Content\n\nGET /floors\n200 OK\n[{"id":1,"name":"Депо","height":3},{"id":2,"name":"Чердак","height":2}]\n` | `POST /migrate\n204 No Content\n\nGET /floors\n200 OK\n[{"id":1,"name":"Депо","height":3},{"id":2,"name":"Чердак","height":2}]\n` |
| asp-ex-936 | PASS | passed | `PUT /seats/1\n200 OK\n{"id":1,"owner":"Марк","version":2}\n\nPUT /seats/1\n409 Conflict\n"Место уже занял Марк"\n` | `PUT /seats/1\n200 OK\n{"id":1,"owner":"Марк","version":2}\n\nPUT /seats/1\n409 Conflict\n"Место уже занял Марк"\n` |
| asp-ex-937 | PASS | passed | `POST /tickets/1/refund\n200 OK\n100\n\nPOST /tickets/2/refund\n200 OK\n50\n\nGET /tickets\n200 OK\n[3,4]\n` | `POST /tickets/1/refund\n200 OK\n100\n\nPOST /tickets/2/refund\n200 OK\n50\n\nGET /tickets\n200 OK\n[3,4]\n` |

Итог: **691/691**.

Повторить: `npm run content:verify-wasm` (нужны отчёт CF-202 и браузер: Microsoft Edge на Windows, Chromium из Playwright на других системах).