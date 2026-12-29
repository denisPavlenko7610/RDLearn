# CF-204 — Отклонение неверных решений

Проверено: 2026-12-29T23:29:27.159Z. Для каждого задания отправлен C# вариант, печатающий уникальную строку `INTENTIONALLY_WRONG_<ID>`. Ожидаемый вывод задания при этом не менялся; production runner обязан вернуть `failed-tests`.

| ID | Результат | Статус runner | Ожидалось | Неверный вывод |
|---|---|---|---|---|
| adv-ex-001 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-001\n` |
| adv-ex-002 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-002\n` |
| adv-ex-003 | REJECTED | failed-tests | `фильтр,насос\n` | `INTENTIONALLY_WRONG_adv-ex-003\n` |
| adv-ex-004 | REJECTED | failed-tests | `1 2 фильтр,насос\n` | `INTENTIONALLY_WRONG_adv-ex-004\n` |
| adv-ex-005 | REJECTED | failed-tests | `2,3 -> 3,3\n` | `INTENTIONALLY_WRONG_adv-ex-005\n` |
| adv-ex-006 | REJECTED | failed-tests | `3 4\n` | `INTENTIONALLY_WRONG_adv-ex-006\n` |
| adv-ex-007 | REJECTED | failed-tests | `12\n` | `INTENTIONALLY_WRONG_adv-ex-007\n` |
| adv-ex-008 | REJECTED | failed-tests | `40,15,70\n` | `INTENTIONALLY_WRONG_adv-ex-008\n` |
| adv-ex-009 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_adv-ex-009\n` |
| adv-ex-010 | REJECTED | failed-tests | `ошибка: min\n` | `INTENTIONALLY_WRONG_adv-ex-010\n` |
| adv-ex-011 | REJECTED | failed-tests | `4\n` | `INTENTIONALLY_WRONG_adv-ex-011\n` |
| adv-ex-012 | REJECTED | failed-tests | `не найден\n` | `INTENTIONALLY_WRONG_adv-ex-012\n` |
| adv-ex-013 | REJECTED | failed-tests | `3 4\n` | `INTENTIONALLY_WRONG_adv-ex-013\n` |
| adv-ex-014 | REJECTED | failed-tests | `0 1 2 ` | `INTENTIONALLY_WRONG_adv-ex-014\n` |
| adv-ex-015 | REJECTED | failed-tests | `0;1;2;\n` | `INTENTIONALLY_WRONG_adv-ex-015\n` |
| adv-ex-016 | REJECTED | failed-tests | `3 5 6 ` | `INTENTIONALLY_WRONG_adv-ex-016\n` |
| adv-ex-017 | REJECTED | failed-tests | `9\n` | `INTENTIONALLY_WRONG_adv-ex-017\n` |
| adv-ex-018 | REJECTED | failed-tests | `4 14\n` | `INTENTIONALLY_WRONG_adv-ex-018\n` |
| adv-ex-019 | REJECTED | failed-tests | `99,0,12,42\n` | `INTENTIONALLY_WRONG_adv-ex-019\n` |
| adv-ex-020 | REJECTED | failed-tests | `19\n` | `INTENTIONALLY_WRONG_adv-ex-020\n` |
| adv-ex-021 | REJECTED | failed-tests | `1,4,6,4\n` | `INTENTIONALLY_WRONG_adv-ex-021\n` |
| adv-ex-022 | REJECTED | failed-tests | `1,2 9\n` | `INTENTIONALLY_WRONG_adv-ex-022\n` |
| adv-ex-023 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_adv-ex-023\n` |
| adv-ex-024 | REJECTED | failed-tests | `сбой\n0\n` | `INTENTIONALLY_WRONG_adv-ex-024\n` |
| adv-ex-025 | REJECTED | failed-tests | `есть\nнет\n` | `INTENTIONALLY_WRONG_adv-ex-025\n` |
| adv-ex-026 | REJECTED | failed-tests | `False 4\n` | `INTENTIONALLY_WRONG_adv-ex-026\n` |
| adv-ex-027 | REJECTED | failed-tests | `тревога\nпроверка\nотчёт\n` | `INTENTIONALLY_WRONG_adv-ex-027\n` |
| adv-ex-028 | REJECTED | failed-tests | `насос\nклапан\nдатчик\n` | `INTENTIONALLY_WRONG_adv-ex-028\n` |
| adv-ex-029 | REJECTED | failed-tests | `1 4\n` | `INTENTIONALLY_WRONG_adv-ex-029\n` |
| adv-ex-030 | REJECTED | failed-tests | `1,4,9\n` | `INTENTIONALLY_WRONG_adv-ex-030\n` |
| adv-ex-031 | REJECTED | failed-tests | `10 99\n` | `INTENTIONALLY_WRONG_adv-ex-031\n` |
| adv-ex-032 | REJECTED | failed-tests | `7\n` | `INTENTIONALLY_WRONG_adv-ex-032\n` |
| adv-ex-033 | REJECTED | failed-tests | `1,4,9\n` | `INTENTIONALLY_WRONG_adv-ex-033\n` |
| adv-ex-034 | REJECTED | failed-tests | `6 3\n` | `INTENTIONALLY_WRONG_adv-ex-034\n` |
| adv-ex-035 | REJECTED | failed-tests | `Мира Кай Рен ` | `INTENTIONALLY_WRONG_adv-ex-035\n` |
| adv-ex-036 | REJECTED | failed-tests | `-1,0,2147483647\n` | `INTENTIONALLY_WRONG_adv-ex-036\n` |
| adv-ex-037 | REJECTED | failed-tests | `4 10 4\n` | `INTENTIONALLY_WRONG_adv-ex-037\n` |
| adv-ex-038 | REJECTED | failed-tests | `5,7\n` | `INTENTIONALLY_WRONG_adv-ex-038\n` |
| adv-ex-039 | REJECTED | failed-tests | `A 5\nB 1\n` | `INTENTIONALLY_WRONG_adv-ex-039\n` |
| adv-ex-040 | REJECTED | failed-tests | `2,5,5,9\n` | `INTENTIONALLY_WRONG_adv-ex-040\n` |
| adv-ex-041 | REJECTED | failed-tests | `температура\nнеизвестный\nдавление\n` | `INTENTIONALLY_WRONG_adv-ex-041\n` |
| adv-ex-042 | REJECTED | failed-tests | `1 12\n2 0\n` | `INTENTIONALLY_WRONG_adv-ex-042\n` |
| adv-ex-043 | REJECTED | failed-tests | `Кай:фильтр,Рен:насос,Рен:кабель\n` | `INTENTIONALLY_WRONG_adv-ex-043\n` |
| adv-ex-044 | REJECTED | failed-tests | `1,2,3\n` | `INTENTIONALLY_WRONG_adv-ex-044\n` |
| adv-ex-045 | REJECTED | failed-tests | `0\n` | `INTENTIONALLY_WRONG_adv-ex-045\n` |
| adv-ex-046 | REJECTED | failed-tests | `3 18\n` | `INTENTIONALLY_WRONG_adv-ex-046\n` |
| adv-ex-047 | REJECTED | failed-tests | `4,6,8\n` | `INTENTIONALLY_WRONG_adv-ex-047\n` |
| adv-ex-048 | REJECTED | failed-tests | `4,6,8\n` | `INTENTIONALLY_WRONG_adv-ex-048\n` |
| adv-ex-049 | REJECTED | failed-tests | `сбой насоса\n` | `INTENTIONALLY_WRONG_adv-ex-049\n` |
| adv-ex-050 | REJECTED | failed-tests | `насос\nклапан\n` | `INTENTIONALLY_WRONG_adv-ex-050\n` |
| adv-ex-051 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_adv-ex-051\n` |
| adv-ex-052 | REJECTED | failed-tests | `отмена\n` | `INTENTIONALLY_WRONG_adv-ex-052\n` |
| adv-ex-053 | REJECTED | failed-tests | `1,2\n` | `INTENTIONALLY_WRONG_adv-ex-053\n` |
| adv-ex-054 | REJECTED | failed-tests | `40\n` | `INTENTIONALLY_WRONG_adv-ex-054\n` |
| adv-ex-055 | REJECTED | failed-tests | `дальний\n` | `INTENTIONALLY_WRONG_adv-ex-055\n` |
| adv-ex-056 | REJECTED | failed-tests | `резерв\n` | `INTENTIONALLY_WRONG_adv-ex-056\n` |
| adv-ex-057 | REJECTED | failed-tests | `6\n` | `INTENTIONALLY_WRONG_adv-ex-057\n` |
| adv-ex-058 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_adv-ex-058\n` |
| adv-ex-059 | REJECTED | failed-tests | `таймаут\n` | `INTENTIONALLY_WRONG_adv-ex-059\n` |
| adv-ex-060 | REJECTED | failed-tests | `таймаут\n` | `INTENTIONALLY_WRONG_adv-ex-060\n` |
| adv-ex-061 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-061\n` |
| adv-ex-062 | REJECTED | failed-tests | `8\n` | `INTENTIONALLY_WRONG_adv-ex-062\n` |
| adv-ex-063 | REJECTED | failed-tests | `6 4 10\n` | `INTENTIONALLY_WRONG_adv-ex-063\n` |
| adv-ex-064 | REJECTED | failed-tests | `не хватает\n10\n` | `INTENTIONALLY_WRONG_adv-ex-064\n` |
| adv-ex-065 | REJECTED | failed-tests | `5\n` | `INTENTIONALLY_WRONG_adv-ex-065\n` |
| adv-ex-066 | REJECTED | failed-tests | `9\n` | `INTENTIONALLY_WRONG_adv-ex-066\n` |
| adv-ex-067 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-067\n` |
| adv-ex-068 | REJECTED | failed-tests | `сбой\n1\n` | `INTENTIONALLY_WRONG_adv-ex-068\n` |
| adv-ex-069 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-069\n` |
| adv-ex-070 | REJECTED | failed-tests | `70 70 1\n` | `INTENTIONALLY_WRONG_adv-ex-070\n` |
| adv-ex-071 | REJECTED | failed-tests | `6\n` | `INTENTIONALLY_WRONG_adv-ex-071\n` |
| adv-ex-072 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-072\n` |
| adv-ex-073 | REJECTED | failed-tests | `1 2\n` | `INTENTIONALLY_WRONG_adv-ex-073\n` |
| adv-ex-074 | REJECTED | failed-tests | `открыт\n` | `INTENTIONALLY_WRONG_adv-ex-074\n` |
| adv-ex-075 | REJECTED | failed-tests | `тревога\n` | `INTENTIONALLY_WRONG_adv-ex-075\n` |
| adv-ex-076 | REJECTED | failed-tests | `буфер\nсеть\n` | `INTENTIONALLY_WRONG_adv-ex-076\n` |
| adv-ex-077 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_adv-ex-077\n` |
| adv-ex-078 | REJECTED | failed-tests | `5 3\n` | `INTENTIONALLY_WRONG_adv-ex-078\n` |
| adv-ex-079 | REJECTED | failed-tests | `{"Level":3,"Name":"base"}\nTrue\n` | `INTENTIONALLY_WRONG_adv-ex-079\n` |
| adv-ex-080 | REJECTED | failed-tests | `"3;4" Point { X = 3, Y = 4 }\n` | `INTENTIONALLY_WRONG_adv-ex-080\n` |
| adv-ex-081 | REJECTED | failed-tests | `2 21 C\n` | `INTENTIONALLY_WRONG_adv-ex-081\n` |
| adv-ex-082 | REJECTED | failed-tests | `версия 7\n` | `INTENTIONALLY_WRONG_adv-ex-082\n` |
| adv-ex-083 | REJECTED | failed-tests | `отклонено\n` | `INTENTIONALLY_WRONG_adv-ex-083\n` |
| adv-ex-084 | REJECTED | failed-tests | `повреждено\n` | `INTENTIONALLY_WRONG_adv-ex-084\n` |
| adv-ex-085 | REJECTED | failed-tests | `0\n` | `INTENTIONALLY_WRONG_adv-ex-085\n` |
| adv-ex-086 | REJECTED | failed-tests | `42 True\n` | `INTENTIONALLY_WRONG_adv-ex-086\n` |
| adv-ex-087 | REJECTED | failed-tests | `в срок\n` | `INTENTIONALLY_WRONG_adv-ex-087\n` |
| adv-ex-088 | REJECTED | failed-tests | `1\n` | `INTENTIONALLY_WRONG_adv-ex-088\n` |
| adv-ex-089 | REJECTED | failed-tests | `3 0\n` | `INTENTIONALLY_WRONG_adv-ex-089\n` |
| adv-ex-090 | REJECTED | failed-tests | `нет\n` | `INTENTIONALLY_WRONG_adv-ex-090\n` |
| adv-ex-091 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_adv-ex-091\n` |
| adv-ex-092 | REJECTED | failed-tests | `False\n` | `INTENTIONALLY_WRONG_adv-ex-092\n` |
| adv-ex-093 | REJECTED | failed-tests | `event=login user=mira\n` | `INTENTIONALLY_WRONG_adv-ex-093\n` |
| adv-ex-094 | REJECTED | failed-tests | `user=mira\ntoken=***\nsize=6\n` | `INTENTIONALLY_WRONG_adv-ex-094\n` |
| adv-ex-095 | REJECTED | failed-tests | `True 5050\n` | `INTENTIONALLY_WRONG_adv-ex-095\n` |
| adv-ex-096 | REJECTED | failed-tests | `701 True\n` | `INTENTIONALLY_WRONG_adv-ex-096\n` |
| adv-ex-097 | REJECTED | failed-tests | `Name=Кай\nLevel=3\n` | `INTENTIONALLY_WRONG_adv-ex-097\n` |
| adv-ex-098 | REJECTED | failed-tests | `нет\n` | `INTENTIONALLY_WRONG_adv-ex-098\n` |
| adv-ex-099 | REJECTED | failed-tests | `start,stop\n` | `INTENTIONALLY_WRONG_adv-ex-099\n` |
| adv-ex-100 | REJECTED | failed-tests | `нет\n` | `INTENTIONALLY_WRONG_adv-ex-100\n` |
| adv-ex-101 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_adv-ex-101\n` |
| adv-ex-102 | REJECTED | failed-tests | `норма\n` | `INTENTIONALLY_WRONG_adv-ex-102\n` |
| adv-ex-103 | REJECTED | failed-tests | `N-1 5 C\n` | `INTENTIONALLY_WRONG_adv-ex-103\n` |
| adv-ex-104 | REJECTED | failed-tests | `нет поля: Unit\n` | `INTENTIONALLY_WRONG_adv-ex-104\n` |
| adv-ex-105 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_adv-ex-105\n` |
| adv-ex-106 | REJECTED | failed-tests | `1\n` | `INTENTIONALLY_WRONG_adv-ex-106\n` |
| adv-ex-107 | REJECTED | failed-tests | `pong\n` | `INTENTIONALLY_WRONG_adv-ex-107\n` |
| adv-ex-108 | REJECTED | failed-tests | `pong\nполдень\n` | `INTENTIONALLY_WRONG_adv-ex-108\n` |
| adv-ex-109 | REJECTED | failed-tests | `итого 5\n` | `INTENTIONALLY_WRONG_adv-ex-109\n` |
| adv-ex-110 | REJECTED | failed-tests | `8\n` | `INTENTIONALLY_WRONG_adv-ex-110\n` |
| adv-ex-111 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_adv-ex-111\n` |
| adv-ex-112 | REJECTED | failed-tests | `отчёт: mira\nотчёт: ren\n` | `INTENTIONALLY_WRONG_adv-ex-112\n` |
| adv-ex-113 | REJECTED | failed-tests | `1 3\n` | `INTENTIONALLY_WRONG_adv-ex-113\n` |
| adv-ex-114 | REJECTED | failed-tests | `не сохранено\n` | `INTENTIONALLY_WRONG_adv-ex-114\n` |
| adv-ex-115 | REJECTED | failed-tests | `80\n` | `INTENTIONALLY_WRONG_adv-ex-115\n` |
| adv-ex-116 | REJECTED | failed-tests | `70\n70\n` | `INTENTIONALLY_WRONG_adv-ex-116\n` |
| adv-ex-117 | REJECTED | failed-tests | `всего 12\n` | `INTENTIONALLY_WRONG_adv-ex-117\n` |
| adv-ex-118 | REJECTED | failed-tests | `True 3\n` | `INTENTIONALLY_WRONG_adv-ex-118\n` |
| adv-ex-119 | REJECTED | failed-tests | `pump=8\nvalve=7\n` | `INTENTIONALLY_WRONG_adv-ex-119\n` |
| adv-ex-120 | REJECTED | failed-tests | `{"pump":5,"valve":7}\nTrue\n` | `INTENTIONALLY_WRONG_adv-ex-120\n` |
| alg-ex-001 | REJECTED | failed-tests | `1: 4 -> 4\n2: 7 -> 11\n3: 2 -> 13\n` | `INTENTIONALLY_WRONG_alg-ex-001\n` |
| alg-ex-002 | REJECTED | failed-tests | `9\n` | `INTENTIONALLY_WRONG_alg-ex-002\n` |
| alg-ex-003 | REJECTED | failed-tests | `5 6\n` | `INTENTIONALLY_WRONG_alg-ex-003\n` |
| alg-ex-004 | REJECTED | failed-tests | `повтор 9, проверок 4\n` | `INTENTIONALLY_WRONG_alg-ex-004\n` |
| alg-ex-005 | REJECTED | failed-tests | `10\n` | `INTENTIONALLY_WRONG_alg-ex-005\n` |
| alg-ex-006 | REJECTED | failed-tests | `1594323\nвызовов: 5\n` | `INTENTIONALLY_WRONG_alg-ex-006\n` |
| alg-ex-007 | REJECTED | failed-tests | `5 3 8 0 0 0\n` | `INTENTIONALLY_WRONG_alg-ex-007\n` |
| alg-ex-008 | REJECTED | failed-tests | `1 5 4 3 2 6\n` | `INTENTIONALLY_WRONG_alg-ex-008\n` |
| alg-ex-009 | REJECTED | failed-tests | `90 70\n` | `INTENTIONALLY_WRONG_alg-ex-009\n` |
| alg-ex-010 | REJECTED | failed-tests | `-5, показание 2\n` | `INTENTIONALLY_WRONG_alg-ex-010\n` |
| alg-ex-011 | REJECTED | failed-tests | `5 8 99 12 16\n` | `INTENTIONALLY_WRONG_alg-ex-011\n` |
| alg-ex-012 | REJECTED | failed-tests | `2: 3 9\n` | `INTENTIONALLY_WRONG_alg-ex-012\n` |
| alg-ex-013 | REJECTED | failed-tests | `17\n10\n7\n` | `INTENTIONALLY_WRONG_alg-ex-013\n` |
| alg-ex-014 | REJECTED | failed-tests | `отрезков 3, шагов 4\n` | `INTENTIONALLY_WRONG_alg-ex-014\n` |
| alg-ex-015 | REJECTED | failed-tests | `нет\n` | `INTENTIONALLY_WRONG_alg-ex-015\n` |
| alg-ex-016 | REJECTED | failed-tests | `e\n` | `INTENTIONALLY_WRONG_alg-ex-016\n` |
| alg-ex-017 | REJECTED | failed-tests | `3 6\n2 5\n1 4\n` | `INTENTIONALLY_WRONG_alg-ex-017\n` |
| alg-ex-018 | REJECTED | failed-tests | `20\n` | `INTENTIONALLY_WRONG_alg-ex-018\n` |
| alg-ex-019 | REJECTED | failed-tests | `4 4 4 8 8\n` | `INTENTIONALLY_WRONG_alg-ex-019\n` |
| alg-ex-020 | REJECTED | failed-tests | `3 гостей в 12\n` | `INTENTIONALLY_WRONG_alg-ex-020\n` |
| alg-ex-021 | REJECTED | failed-tests | `3 1 4 1 5\nвместимость 8, копирований 6\n` | `INTENTIONALLY_WRONG_alg-ex-021\n` |
| alg-ex-022 | REJECTED | failed-tests | `20 40\nудалено 3\n` | `INTENTIONALLY_WRONG_alg-ex-022\n` |
| alg-ex-023 | REJECTED | failed-tests | `Порт → Рынок → Депо\n` | `INTENTIONALLY_WRONG_alg-ex-023\n` |
| alg-ex-024 | REJECTED | failed-tests | `цикл с узла 2\n` | `INTENTIONALLY_WRONG_alg-ex-024\n` |
| alg-ex-025 | REJECTED | failed-tests | `ошибка в символе 11\n` | `INTENTIONALLY_WRONG_alg-ex-025\n` |
| alg-ex-026 | REJECTED | failed-tests | `16\n` | `INTENTIONALLY_WRONG_alg-ex-026\n` |
| alg-ex-027 | REJECTED | failed-tests | `Вера, Марк, Кай\n` | `INTENTIONALLY_WRONG_alg-ex-027\n` |
| alg-ex-028 | REJECTED | failed-tests | `6 9 7 \| сумма 22\n` | `INTENTIONALLY_WRONG_alg-ex-028\n` |
| alg-ex-029 | REJECTED | failed-tests | `забрали 2\nзабрали 0\nосталось: 1 \n` | `INTENTIONALLY_WRONG_alg-ex-029\n` |
| alg-ex-030 | REJECTED | failed-tests | `5 5 5 5 4\nсравнений 10\n` | `INTENTIONALLY_WRONG_alg-ex-030\n` |
| alg-ex-031 | REJECTED | failed-tests | `лампа: 3\nнасос: 2\nклапан: 1\nбольше всего: лампа\n` | `INTENTIONALLY_WRONG_alg-ex-031\n` |
| alg-ex-032 | REJECTED | failed-tests | `0 3\n` | `INTENTIONALLY_WRONG_alg-ex-032\n` |
| alg-ex-033 | REJECTED | failed-tests | `опись: 7 3 9\nповторы: 7 3\n` | `INTENTIONALLY_WRONG_alg-ex-033\n` |
| alg-ex-034 | REJECTED | failed-tests | `общие: 3 7\nпроверок 4\n` | `INTENTIONALLY_WRONG_alg-ex-034\n` |
| alg-ex-035 | REJECTED | failed-tests | `1 0 2 1 1\nсамая полная: 2\n` | `INTENTIONALLY_WRONG_alg-ex-035\n` |
| alg-ex-036 | REJECTED | failed-tests | `154 587 967 105 731 \| коллизий 0\n` | `INTENTIONALLY_WRONG_alg-ex-036\n` |
| alg-ex-037 | REJECTED | failed-tests | `(3, 5): 3\n(1, 2): 1\n` | `INTENTIONALLY_WRONG_alg-ex-037\n` |
| alg-ex-038 | REJECTED | failed-tests | `панелей 2\nA-7: 3\nB-1: 1\n` | `INTENTIONALLY_WRONG_alg-ex-038\n` |
| alg-ex-039 | REJECTED | failed-tests | `11\n20\nнет\nзаписей 2\n` | `INTENTIONALLY_WRONG_alg-ex-039\n` |
| alg-ex-040 | REJECTED | failed-tests | `корзин 8, самая длинная 2, найдено 6\n` | `INTENTIONALLY_WRONG_alg-ex-040\n` |
| alg-ex-041 | REJECTED | failed-tests | `1 4 2 5\n1 2 4 5\n1 2 4 5\nобменов 4\n` | `INTENTIONALLY_WRONG_alg-ex-041\n` |
| alg-ex-042 | REJECTED | failed-tests | `1 2 3 4 5\nпроходов 2, сравнений 7\n` | `INTENTIONALLY_WRONG_alg-ex-042\n` |
| alg-ex-043 | REJECTED | failed-tests | `10 13 14 29 37\nобменов 3\n` | `INTENTIONALLY_WRONG_alg-ex-043\n` |
| alg-ex-044 | REJECTED | failed-tests | `1 2 3 4 5 6\nсдвигов 1\n` | `INTENTIONALLY_WRONG_alg-ex-044\n` |
| alg-ex-045 | REJECTED | failed-tests | `1 2 5 5 7 9 12 15\n` | `INTENTIONALLY_WRONG_alg-ex-045\n` |
| alg-ex-046 | REJECTED | failed-tests | `A2031 D2031 B2045 C2045\n` | `INTENTIONALLY_WRONG_alg-ex-046\n` |
| alg-ex-047 | REJECTED | failed-tests | `опора 5 на месте 2, верно: True\n` | `INTENTIONALLY_WRONG_alg-ex-047\n` |
| alg-ex-048 | REJECTED | failed-tests | `0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 5\nв пределе\n` | `INTENTIONALLY_WRONG_alg-ex-048\n` |
| alg-ex-049 | REJECTED | failed-tests | `9 4 5 1 3 2\nкуча: True\n` | `INTENTIONALLY_WRONG_alg-ex-049\n` |
| alg-ex-050 | REJECTED | failed-tests | `готовый: вставки 63, куча 593\nобратный: вставки 2016, куча 525\nслучайный: вставки 1090, куча 570\n` | `INTENTIONALLY_WRONG_alg-ex-050\n` |
| alg-ex-201 | REJECTED | failed-tests | `9 7 5 5 3 2\n` | `INTENTIONALLY_WRONG_alg-ex-201\n` |
| alg-ex-202 | REJECTED | failed-tests | `[книга]\n` | `INTENTIONALLY_WRONG_alg-ex-202\n` |
| alg-ex-203 | REJECTED | failed-tests | `0 3 9 0 \| долго ждали: 1\n` | `INTENTIONALLY_WRONG_alg-ex-203\n` |
| alg-ex-204 | REJECTED | failed-tests | `с ночи 4, худшая 33\n` | `INTENTIONALLY_WRONG_alg-ex-204\n` |
| alg-ex-205 | REJECTED | failed-tests | `Порт — A1, A2\nРынок — B7\n` | `INTENTIONALLY_WRONG_alg-ex-205\n` |
| alg-ex-206 | REJECTED | failed-tests | `с 3, подряд 4\n` | `INTENTIONALLY_WRONG_alg-ex-206\n` |
| alg-ex-207 | REJECTED | failed-tests | `Orion\nMAST\nKai\nповторов 3\n` | `INTENTIONALLY_WRONG_alg-ex-207\n` |
| alg-ex-208 | REJECTED | failed-tests | `12: 2\n7: 3\n17: 4\n4: 0\n` | `INTENTIONALLY_WRONG_alg-ex-208\n` |
| alg-ex-209 | REJECTED | failed-tests | `2 и 3\nпервая\n` | `INTENTIONALLY_WRONG_alg-ex-209\n` |
| alg-ex-210 | REJECTED | failed-tests | `2 клапан\n3 насос\n7 насос\n7 насос\n7 клапан\n19 клапан\n20 насос\n` | `INTENTIONALLY_WRONG_alg-ex-210\n` |
| alg-ex-211 | REJECTED | failed-tests | `44\n` | `INTENTIONALLY_WRONG_alg-ex-211\n` |
| alg-ex-212 | REJECTED | failed-tests | `1 Mark 9\n1 Dasha 3\n1 Zoya 3\n2 Kai 5\n` | `INTENTIONALLY_WRONG_alg-ex-212\n` |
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
| cs-ex-047 | REJECTED | failed-tests | `2700\n` | `INTENTIONALLY_WRONG_cs-ex-047\n` |
| cs-ex-048 | REJECTED | failed-tests | `5\n100\n` | `INTENTIONALLY_WRONG_cs-ex-048\n` |
| cs-ex-049 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_cs-ex-049\n` |
| cs-ex-050 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_cs-ex-050\n` |
| cs-ex-051 | REJECTED | failed-tests | `COLD\n` | `INTENTIONALLY_WRONG_cs-ex-051\n` |
| cs-ex-052 | REJECTED | failed-tests | `Screen SCR-07\n` | `INTENTIONALLY_WRONG_cs-ex-052\n` |
| cs-ex-053 | REJECTED | failed-tests | `[1987] Night Maps\n` | `INTENTIONALLY_WRONG_cs-ex-053\n` |
| cs-ex-054 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_cs-ex-054\n` |
| cs-ex-055 | REJECTED | failed-tests | `10\n22\n34\n46\n` | `INTENTIONALLY_WRONG_cs-ex-055\n` |
| cs-ex-056 | REJECTED | failed-tests | `15\n` | `INTENTIONALLY_WRONG_cs-ex-056\n` |
| cs-ex-057 | REJECTED | failed-tests | `5\n` | `INTENTIONALLY_WRONG_cs-ex-057\n` |
| cs-ex-058 | REJECTED | failed-tests | `3\n10\n` | `INTENTIONALLY_WRONG_cs-ex-058\n` |
| cs-ex-059 | REJECTED | failed-tests | `3 of 5\n` | `INTENTIONALLY_WRONG_cs-ex-059\n` |
| cs-ex-060 | REJECTED | failed-tests | `2\n4\n` | `INTENTIONALLY_WRONG_cs-ex-060\n` |
| cs-ex-061 | REJECTED | failed-tests | `8\n5\n` | `INTENTIONALLY_WRONG_cs-ex-061\n` |
| cs-ex-062 | REJECTED | failed-tests | `2700\n2700\n` | `INTENTIONALLY_WRONG_cs-ex-062\n` |
| cs-ex-063 | REJECTED | failed-tests | `cocoa\ntoast\nsoup\n` | `INTENTIONALLY_WRONG_cs-ex-063\n` |
| cs-ex-064 | REJECTED | failed-tests | `9\n` | `INTENTIONALLY_WRONG_cs-ex-064\n` |
| cs-ex-065 | REJECTED | failed-tests | `East: 2\nPort: 1\n` | `INTENTIONALLY_WRONG_cs-ex-065\n` |
| cs-ex-066 | REJECTED | failed-tests | `knee\n` | `INTENTIONALLY_WRONG_cs-ex-066\n` |
| cs-ex-067 | REJECTED | failed-tests | `7\n` | `INTENTIONALLY_WRONG_cs-ex-067\n` |
| cs-ex-068 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_cs-ex-068\n` |
| cs-ex-069 | REJECTED | failed-tests | `N7: 12\n` | `INTENTIONALLY_WRONG_cs-ex-069\n` |
| cs-ex-070 | REJECTED | failed-tests | `RADIO: HELP\nLAMP: HELP\n` | `INTENTIONALLY_WRONG_cs-ex-070\n` |
| cs-ex-071 | REJECTED | failed-tests | `65\n1\n` | `INTENTIONALLY_WRONG_cs-ex-071\n` |
| cs-ex-072 | REJECTED | failed-tests | `Atlas\nLights\nRiver\n` | `INTENTIONALLY_WRONG_cs-ex-072\n` |
| cs-ex-073 | REJECTED | failed-tests | `3\n7\n` | `INTENTIONALLY_WRONG_cs-ex-073\n` |
| csc-ex-001 | REJECTED | failed-tests | `00000101\n` | `INTENTIONALLY_WRONG_csc-ex-001\n` |
| csc-ex-002 | REJECTED | failed-tests | `2900000000\n966666666\n` | `INTENTIONALLY_WRONG_csc-ex-002\n` |
| csc-ex-003 | REJECTED | failed-tests | `Bucket: 7\nChecks: 2\n` | `INTENTIONALLY_WRONG_csc-ex-003\n` |
| csc-ex-004 | REJECTED | failed-tests | `Longest: 1\n` | `INTENTIONALLY_WRONG_csc-ex-004\n` |
| dp-ex-001 | REJECTED | failed-tests | `топливо 110, вода 50, всего 160\n` | `INTENTIONALLY_WRONG_dp-ex-001\n` |
| dp-ex-002 | REJECTED | failed-tests | `строк: 3\nмасло: 40 \| фильтр: 15 \| итого: 55\n` | `INTENTIONALLY_WRONG_dp-ex-002\n` |
| dp-ex-003 | REJECTED | failed-tests | `среднее: 0\n` | `INTENTIONALLY_WRONG_dp-ex-003\n` |
| dp-ex-004 | REJECTED | failed-tests | `сумма: 12\nsum;12\n` | `INTENTIONALLY_WRONG_dp-ex-004\n` |
| dp-ex-005 | REJECTED | failed-tests | `150\n` | `INTENTIONALLY_WRONG_dp-ex-005\n` |
| dp-ex-006 | REJECTED | failed-tests | `250\n` | `INTENTIONALLY_WRONG_dp-ex-006\n` |
| dp-ex-007 | REJECTED | failed-tests | `50\n16\n` | `INTENTIONALLY_WRONG_dp-ex-007\n` |
| dp-ex-008 | REJECTED | failed-tests | `0: договор соблюдён\n0: договор соблюдён\n` | `INTENTIONALLY_WRONG_dp-ex-008\n` |
| dp-ex-009 | REJECTED | failed-tests | `печать: отчёт\nпечать: отчёт\nскан\n` | `INTENTIONALLY_WRONG_dp-ex-009\n` |
| dp-ex-010 | REJECTED | failed-tests | `остаток: 50\nостаток: 50\n` | `INTENTIONALLY_WRONG_dp-ex-010\n` |
| dp-ex-011 | REJECTED | failed-tests | `в памяти: A-1,A-2\n` | `INTENTIONALLY_WRONG_dp-ex-011\n` |
| dp-ex-012 | REJECTED | failed-tests | `A-1: принят\nA-2: повторить позже\nA-3: принят\n` | `INTENTIONALLY_WRONG_dp-ex-012\n` |
| dp-ex-013 | REJECTED | failed-tests | `разведчик: взлетает, сканирует\nбур: копает\n` | `INTENTIONALLY_WRONG_dp-ex-013\n` |
| dp-ex-014 | REJECTED | failed-tests | `ход 1: Laser 50\nход 2: Laser 50\nход 3: Hammer 10\nход 4: Hammer 10\nочки: 120\n` | `INTENTIONALLY_WRONG_dp-ex-014\n` |
| dp-ex-015 | REJECTED | failed-tests | `30: True, баланс 70\n500: False, баланс 70\n-50: False, баланс 70\n` | `INTENTIONALLY_WRONG_dp-ex-015\n` |
| dp-ex-016 | REJECTED | failed-tests | `False\n100 + 10 = 110\n` | `INTENTIONALLY_WRONG_dp-ex-016\n` |
| dp-ex-017 | REJECTED | failed-tests | `total;7\ntotal=7\nнеизвестный формат\n` | `INTENTIONALLY_WRONG_dp-ex-017\n` |
| dp-ex-018 | REJECTED | failed-tests | `готово: total;12\nготово: {"total":12}\n` | `INTENTIONALLY_WRONG_dp-ex-018\n` |
| dp-ex-019 | REJECTED | failed-tests | `скорпион за укрытием: скала\nволк за укрытием: ель\n` | `INTENTIONALLY_WRONG_dp-ex-019\n` |
| dp-ex-020 | REJECTED | failed-tests | `панель белая, кнопка синяя\nпанель чёрная, кнопка жёлтая\n` | `INTENTIONALLY_WRONG_dp-ex-020\n` |
| dp-ex-021 | REJECTED | failed-tests | `sensor/7: таймаут 5000, повторов 3\n` | `INTENTIONALLY_WRONG_dp-ex-021\n` |
| dp-ex-022 | REJECTED | failed-tests | `lamp: a\nlamp: a,b\n` | `INTENTIONALLY_WRONG_dp-ex-022\n` |
| dp-ex-023 | REJECTED | failed-tests | `Шаблон: итоги, риски\nОтчёт: итоги, риски, графики\n` | `INTENTIONALLY_WRONG_dp-ex-023\n` |
| dp-ex-024 | REJECTED | failed-tests | `образец: дрон 100, танк 300\nволна: дрон 70, танк 300\n` | `INTENTIONALLY_WRONG_dp-ex-024\n` |
| dp-ex-025 | REJECTED | failed-tests | `старт\nчитаю настройки\nяркость 80\nяркость 80\nяркость 80\n` | `INTENTIONALLY_WRONG_dp-ex-025\n` |
| dp-ex-026 | REJECTED | failed-tests | `первая: записей 1, ждали 1\nвторая: записей 1, ждали 1\n` | `INTENTIONALLY_WRONG_dp-ex-026\n` |
| dp-ex-027 | REJECTED | failed-tests | `32F -> 0\n95F -> 35\n212F -> 100\n` | `INTENTIONALLY_WRONG_dp-ex-027\n` |
| dp-ex-028 | REJECTED | failed-tests | `500: Paid\n1500: NotEnoughMoney\n-1: Failed\n` | `INTENTIONALLY_WRONG_dp-ex-028\n` |
| dp-ex-029 | REJECTED | failed-tests | `круг размера 5\nкоробка размера 5\n<круг size="5" />\n<коробка size="5" />\n` | `INTENTIONALLY_WRONG_dp-ex-029\n` |
| dp-ex-030 | REJECTED | failed-tests | `Speaker: 32\nSpeaker: 0\nLamp: 10\nLamp: 0\n` | `INTENTIONALLY_WRONG_dp-ex-030\n` |
| dp-ex-031 | REJECTED | failed-tests | `всего 125\nпустая 0\n` | `INTENTIONALLY_WRONG_dp-ex-031\n` |
| dp-ex-032 | REJECTED | failed-tests | `Станция\n  Обзор\n  Связь\n    Радио\n    Архив …\n  Выход\n` | `INTENTIONALLY_WRONG_dp-ex-032\n` |
| dp-ex-033 | REJECTED | failed-tests | `ответ на alpha\nклиент увидел ошибку\nget alpha \| ok \| get  \| ошибка\n` | `INTENTIONALLY_WRONG_dp-ex-033\n` |
| dp-ex-034 | REJECTED | failed-tests | `данные док\nданные шлюз\nданные док\nданные шлюз\nобращений к источнику: 3\n` | `INTENTIONALLY_WRONG_dp-ex-034\n` |
| dp-ex-035 | REJECTED | failed-tests | `R4-14\n` | `INTENTIONALLY_WRONG_dp-ex-035\n` |
| dp-ex-036 | REJECTED | failed-tests | `+ питание\n+ воздух\n! связь\n- воздух\n- питание\nзапуск отменён\n` | `INTENTIONALLY_WRONG_dp-ex-036\n` |
| dp-ex-037 | REJECTED | failed-tests | `деревьев 4, создано видов 2\nTrue\n` | `INTENTIONALLY_WRONG_dp-ex-037\n` |
| dp-ex-038 | REJECTED | failed-tests | `жук 70 / жук 100\n` | `INTENTIONALLY_WRONG_dp-ex-038\n` |
| dp-ex-039 | REJECTED | failed-tests | `в списке: план\nв списке: схема\nзагрузка план\nрисую план\nрисую план\n` | `INTENTIONALLY_WRONG_dp-ex-039\n` |
| dp-ex-040 | REJECTED | failed-tests | `гость: нельзя, записей 12\nинженер: очищено, записей 0\n` | `INTENTIONALLY_WRONG_dp-ex-040\n` |
| dp-ex-041 | REJECTED | failed-tests | `'': пусто\n'код': нет цифры\n'код-77': принят\n` | `INTENTIONALLY_WRONG_dp-ex-041\n` |
| dp-ex-042 | REJECTED | failed-tests | `100: смотритель\n101: инженер\n50000: нужен совет станции\n` | `INTENTIONALLY_WRONG_dp-ex-042\n` |
| dp-ex-043 | REJECTED | failed-tests | `(4, 2), в истории 2\n` | `INTENTIONALLY_WRONG_dp-ex-043\n` |
| dp-ex-044 | REJECTED | failed-tests | `+а [а]\n+б [а,б]\n<  [а]\n<  []\n>  [а]\n` | `INTENTIONALLY_WRONG_dp-ex-044\n` |
| dp-ex-045 | REJECTED | failed-tests | `урон 7\n` | `INTENTIONALLY_WRONG_dp-ex-045\n` |
| dp-ex-046 | REJECTED | failed-tests | `5 + 7 - 2 = 10\n100 +: выражение оборвано\n5 % 2: неизвестный знак %\n: выражение оборвано\n` | `INTENTIONALLY_WRONG_dp-ex-046\n` |
| dp-ex-047 | REJECTED | failed-tests | `док шлюз трап склад \| шагов 4\n` | `INTENTIONALLY_WRONG_dp-ex-047\n` |
| dp-ex-048 | REJECTED | failed-tests | `[страница 0]\nзапись 0а\nзапись 0б\n` | `INTENTIONALLY_WRONG_dp-ex-048\n` |
| dp-ex-049 | REJECTED | failed-tests | `пусто: адрес '', отправить: False\nадрес: адрес 'док 7', отправить: True\nдоставка: адрес '', отправить: True\n` | `INTENTIONALLY_WRONG_dp-ex-049\n` |
| dp-ex-050 | REJECTED | failed-tests | `дым: шлюз False, лифт False, сирена True\nотбой: шлюз True, лифт True, сирена False\n` | `INTENTIONALLY_WRONG_dp-ex-050\n` |
| dp-ex-051 | REJECTED | failed-tests | `1: обход, связь\n2: обход, связь\n` | `INTENTIONALLY_WRONG_dp-ex-051\n` |
| dp-ex-052 | REJECTED | failed-tests | `отмена: аб\nотмена: а\nосталось: а\n` | `INTENTIONALLY_WRONG_dp-ex-052\n` |
| dp-ex-053 | REJECTED | failed-tests | `счёт 15\nсчёт 40\nрекорд 40\n` | `INTENTIONALLY_WRONG_dp-ex-053\n` |
| dp-ex-054 | REJECTED | failed-tests | `окно: 10\nокно видело обновлений: 1, подписчиков: 0\n` | `INTENTIONALLY_WRONG_dp-ex-054\n` |
| dp-ex-055 | REJECTED | failed-tests | `New -> Paid\nPaid -> Shipped\nShipped -> Returned\n` | `INTENTIONALLY_WRONG_dp-ex-055\n` |
| dp-ex-056 | REJECTED | failed-tests | `1: Locked\n2: Locked\n3: Blocked\n42: Blocked\nсброс: Locked\n42: Opened\n` | `INTENTIONALLY_WRONG_dp-ex-056\n` |
| dp-ex-057 | REJECTED | failed-tests | `4 кг, Courier: 180\n4 кг, Drone: 150\n9 кг, Courier: 280\n9 кг, Drone: слишком тяжело\n` | `INTENTIONALLY_WRONG_dp-ex-057\n` |
| dp-ex-058 | REJECTED | failed-tests | `2 кг: самовывоз за 0\n10 кг: грузовик за 260\n` | `INTENTIONALLY_WRONG_dp-ex-058\n` |
| dp-ex-059 | REJECTED | failed-tests | `CsvImport: верных 2, сумма 10\nDashImport: верных 2, сумма 10\n` | `INTENTIONALLY_WRONG_dp-ex-059\n` |
| dp-ex-060 | REJECTED | failed-tests | `осматривается\nстреляет\nотдыхает\n--\nосматривается\nрёв!\nтопает\nотдыхает\n--\n` | `INTENTIONALLY_WRONG_dp-ex-060\n` |
| dp-ex-061 | REJECTED | failed-tests | `труб 20 м, клапанов 1\n` | `INTENTIONALLY_WRONG_dp-ex-061\n` |
| dp-ex-062 | REJECTED | failed-tests | `(2 + (3 * 4)) = 14\n` | `INTENTIONALLY_WRONG_dp-ex-062\n` |
| dp-ex-063 | REJECTED | failed-tests | `5: Доброй ночи\n6: Доброе утро\n12: Добрый день\n18: Доброй ночи\n` | `INTENTIONALLY_WRONG_dp-ex-063\n` |
| dp-ex-064 | REJECTED | failed-tests | `урон 0\nурон 12\nурон 4\n` | `INTENTIONALLY_WRONG_dp-ex-064\n` |
| dp-ex-065 | REJECTED | failed-tests | `1: добавлен\n2: добавлен\nномер 1 занят\nгруз 2\nTrue False нет\n` | `INTENTIONALLY_WRONG_dp-ex-065\n` |
| dp-ex-066 | REJECTED | failed-tests | `заказ 4, срок 2\nзаказ 1, срок 8\nконец списка\n` | `INTENTIONALLY_WRONG_dp-ex-066\n` |
| dp-ex-067 | REJECTED | failed-tests | `нет такого счёта\nА 100, Б 50, всего 150\n` | `INTENTIONALLY_WRONG_dp-ex-067\n` |
| dp-ex-068 | REJECTED | failed-tests | `откат: запись 2\n[а, 1], [б, 2], [в, 3]\n` | `INTENTIONALLY_WRONG_dp-ex-068\n` |
| dp-ex-069 | REJECTED | failed-tests | `в витрине: фильтр, лампа\n` | `INTENTIONALLY_WRONG_dp-ex-069\n` |
| dp-ex-070 | REJECTED | failed-tests | `Ори: допущен\nКай: возраст 18–65, налёт от 10 часов\n` | `INTENTIONALLY_WRONG_dp-ex-070\n` |
| dp-ex-071 | REJECTED | failed-tests | `дым,дождь,груз\nдым,дождь,груз\nосталось: дождь,груз\n` | `INTENTIONALLY_WRONG_dp-ex-071\n` |
| dp-ex-072 | REJECTED | failed-tests | `Кай 35, Ида 30\nпересчётов: 0\n` | `INTENTIONALLY_WRONG_dp-ex-072\n` |
| dp-ex-073 | REJECTED | failed-tests | `ящик: 300\nотказ: нет имени\nотказ: неверный вес\n` | `INTENTIONALLY_WRONG_dp-ex-073\n` |
| dp-ex-074 | REJECTED | failed-tests | `оплачено 300\nне число\nмест от 1 до 5\nсписаний: 1\n` | `INTENTIONALLY_WRONG_dp-ex-074\n` |
| dp-ex-075 | REJECTED | failed-tests | `А1: консоль 'готово', веб 201\nА1: консоль 'занято', веб 409\nБ2: консоль 'готово', веб 201\n` | `INTENTIONALLY_WRONG_dp-ex-075\n` |
| dp-ex-076 | REJECTED | failed-tests | `А1 для Ори: True\nА1 для Кай: False\nуведомления: Ори <- отсек А1 ваш\n` | `INTENTIONALLY_WRONG_dp-ex-076\n` |
| dp-ex-077 | REJECTED | failed-tests | `экипаж 3, топливо 80\nэкипаж 3, топливо 0\n` | `INTENTIONALLY_WRONG_dp-ex-077\n` |
| dp-ex-078 | REJECTED | failed-tests | `t=20: норма\np=700: норма\nt=21: норма\np=760: тревога\n` | `INTENTIONALLY_WRONG_dp-ex-078\n` |
| dp-ex-079 | REJECTED | failed-tests | `Добрый день, Ори\nзависимостей в конструкторе: 2\n` | `INTENTIONALLY_WRONG_dp-ex-079\n` |
| dp-ex-080 | REJECTED | failed-tests | `!тревога: дым\n!тревога: вода\n` | `INTENTIONALLY_WRONG_dp-ex-080\n` |
| dp-ex-081 | REJECTED | failed-tests | `100 -> 120\n55 -> 66\nфабрики нет\n` | `INTENTIONALLY_WRONG_dp-ex-081\n` |
| dp-ex-082 | REJECTED | failed-tests | `город: 60\nпорт: 50\nсувенир: 55\nлуна: 60\n` | `INTENTIONALLY_WRONG_dp-ex-082\n` |
| dp-ex-083 | REJECTED | failed-tests | `1 км, ночь False: 30\n1 км, ночь True: 45\n5 км, ночь True: 52\n9 км, ночь True: 94\nчасти: 63 и 94\n` | `INTENTIONALLY_WRONG_dp-ex-083\n` |
| dp-ex-084 | REJECTED | failed-tests | `совпадают\n160\n` | `INTENTIONALLY_WRONG_dp-ex-084\n` |
| dp-ex-085 | REJECTED | failed-tests | `зелёный жёлтый красный зелёный \nпуть 7\n` | `INTENTIONALLY_WRONG_dp-ex-085\n` |
| dp-ex-086 | REJECTED | failed-tests | `23C: 23, до десятков 20\n-5C: -5, до десятков -10\n` | `INTENTIONALLY_WRONG_dp-ex-086\n` |
| dp-ex-087 | REJECTED | failed-tests | `панель: сбой\nспутник: сбой\nрадио: ок\n` | `INTENTIONALLY_WRONG_dp-ex-087\n` |
| dp-ex-088 | REJECTED | failed-tests | `'': ArgumentException\nобращений: 1\n'дым': доставлено\nобращений: 4\n` | `INTENTIONALLY_WRONG_dp-ex-088\n` |
| dp-ex-089 | REJECTED | failed-tests | `pay: True, Paid, возврат 0\ncancel: True, Cancelled, возврат 300\ncancel: False, Cancelled, возврат 300\n` | `INTENTIONALLY_WRONG_dp-ex-089\n` |
| dp-ex-090 | REJECTED | failed-tests | `New: 1, 10\nPaid: 2, 150\nShipped: 0, 0\nCancelled: 1, 70\nвсего: 3, 160\n` | `INTENTIONALLY_WRONG_dp-ex-090\n` |
| gm-ex-001 | REJECTED | failed-tests | `-1\n` | `INTENTIONALLY_WRONG_gm-ex-001\n` |
| gm-ex-002 | REJECTED | failed-tests | `-1\n` | `INTENTIONALLY_WRONG_gm-ex-002\n` |
| gm-ex-003 | REJECTED | failed-tests | `0.75\n` | `INTENTIONALLY_WRONG_gm-ex-003\n` |
| gm-ex-004 | REJECTED | failed-tests | `144\n` | `INTENTIONALLY_WRONG_gm-ex-004\n` |
| gm-ex-005 | REJECTED | failed-tests | `.#.#\n#.#.\n.#.#\n#.#.\n` | `INTENTIONALLY_WRONG_gm-ex-005\n` |
| gm-ex-006 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_gm-ex-006\n` |
| gm-ex-007 | REJECTED | failed-tests | `100\n` | `INTENTIONALLY_WRONG_gm-ex-007\n` |
| gm-ex-008 | REJECTED | failed-tests | `0.5\n` | `INTENTIONALLY_WRONG_gm-ex-008\n` |
| gm-ex-009 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_gm-ex-009\n` |
| gm-ex-010 | REJECTED | failed-tests | `10:05\n` | `INTENTIONALLY_WRONG_gm-ex-010\n` |
| gm-ex-011 | REJECTED | failed-tests | `5.0\n` | `INTENTIONALLY_WRONG_gm-ex-011\n` |
| gm-ex-012 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_gm-ex-012\n` |
| gm-ex-013 | REJECTED | failed-tests | `2 1\n` | `INTENTIONALLY_WRONG_gm-ex-013\n` |
| gm-ex-014 | REJECTED | failed-tests | `-1 -1\n` | `INTENTIONALLY_WRONG_gm-ex-014\n` |
| gm-ex-015 | REJECTED | failed-tests | `7.07 7.07\n` | `INTENTIONALLY_WRONG_gm-ex-015\n` |
| gm-ex-016 | REJECTED | failed-tests | `0.30 0.40\n` | `INTENTIONALLY_WRONG_gm-ex-016\n` |
| gm-ex-017 | REJECTED | failed-tests | `10\n` | `INTENTIONALLY_WRONG_gm-ex-017\n` |
| gm-ex-018 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_gm-ex-018\n` |
| gm-ex-019 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_gm-ex-019\n` |
| gm-ex-020 | REJECTED | failed-tests | `9.502\n` | `INTENTIONALLY_WRONG_gm-ex-020\n` |
| gm-ex-021 | REJECTED | failed-tests | `0.50 0.87\n` | `INTENTIONALLY_WRONG_gm-ex-021\n` |
| gm-ex-022 | REJECTED | failed-tests | `12.0 20.0\n9.0 21.7\n9.0 18.3\n` | `INTENTIONALLY_WRONG_gm-ex-022\n` |
| gm-ex-023 | REJECTED | failed-tests | `45\n` | `INTENTIONALLY_WRONG_gm-ex-023\n` |
| gm-ex-024 | REJECTED | failed-tests | `2\n` | `INTENTIONALLY_WRONG_gm-ex-024\n` |
| gm-ex-025 | REJECTED | failed-tests | `-1 3\n` | `INTENTIONALLY_WRONG_gm-ex-025\n` |
| gm-ex-026 | REJECTED | failed-tests | `5.00 7.00\n` | `INTENTIONALLY_WRONG_gm-ex-026\n` |
| gm-ex-027 | REJECTED | failed-tests | `20\n` | `INTENTIONALLY_WRONG_gm-ex-027\n` |
| gm-ex-028 | REJECTED | failed-tests | `50.0\n` | `INTENTIONALLY_WRONG_gm-ex-028\n` |
| gm-ex-029 | REJECTED | failed-tests | `направо\n` | `INTENTIONALLY_WRONG_gm-ex-029\n` |
| gm-ex-030 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_gm-ex-030\n` |
| gm-ex-031 | REJECTED | failed-tests | `Монета взята\n` | `INTENTIONALLY_WRONG_gm-ex-031\n` |
| gm-ex-032 | REJECTED | failed-tests | `False\n` | `INTENTIONALLY_WRONG_gm-ex-032\n` |
| gm-ex-033 | REJECTED | failed-tests | `4.0 6.0\n` | `INTENTIONALLY_WRONG_gm-ex-033\n` |
| gm-ex-034 | REJECTED | failed-tests | `False\n` | `INTENTIONALLY_WRONG_gm-ex-034\n` |
| gm-ex-035 | REJECTED | failed-tests | `3 4\n` | `INTENTIONALLY_WRONG_gm-ex-035\n` |
| gm-ex-036 | REJECTED | failed-tests | `3 0\n` | `INTENTIONALLY_WRONG_gm-ex-036\n` |
| gm-ex-037 | REJECTED | failed-tests | `6.32\n` | `INTENTIONALLY_WRONG_gm-ex-037\n` |
| gm-ex-038 | REJECTED | failed-tests | `7\n` | `INTENTIONALLY_WRONG_gm-ex-038\n` |
| gm-ex-039 | REJECTED | failed-tests | `5\n` | `INTENTIONALLY_WRONG_gm-ex-039\n` |
| gm-ex-040 | REJECTED | failed-tests | `13.34\n` | `INTENTIONALLY_WRONG_gm-ex-040\n` |
| gm-ex-041 | REJECTED | failed-tests | `11\n` | `INTENTIONALLY_WRONG_gm-ex-041\n` |
| gm-ex-042 | REJECTED | failed-tests | `щука\n` | `INTENTIONALLY_WRONG_gm-ex-042\n` |
| gm-ex-043 | REJECTED | failed-tests | `5.0\n` | `INTENTIONALLY_WRONG_gm-ex-043\n` |
| gm-ex-044 | REJECTED | failed-tests | `1.00\n` | `INTENTIONALLY_WRONG_gm-ex-044\n` |
| gm-ex-045 | REJECTED | failed-tests | `5.00 3.00\n` | `INTENTIONALLY_WRONG_gm-ex-045\n` |
| gm-ex-046 | REJECTED | failed-tests | `3 0\n` | `INTENTIONALLY_WRONG_gm-ex-046\n` |
| gm-ex-047 | REJECTED | failed-tests | `0.0 1.0 -2.0\n` | `INTENTIONALLY_WRONG_gm-ex-047\n` |
| gm-ex-048 | REJECTED | failed-tests | `-0.9 0.5 0.0\n` | `INTENTIONALLY_WRONG_gm-ex-048\n` |
| gm-ex-901 | REJECTED | failed-tests | `Направо 7\nДверь здесь\n` | `INTENTIONALLY_WRONG_gm-ex-901\n` |
| gm-ex-902 | REJECTED | failed-tests | `120\n` | `INTENTIONALLY_WRONG_gm-ex-902\n` |
| gm-ex-903 | REJECTED | failed-tests | `ряд 4, место 3\nряд 0, место 6\n` | `INTENTIONALLY_WRONG_gm-ex-903\n` |
| gm-ex-904 | REJECTED | failed-tests | `60\n` | `INTENTIONALLY_WRONG_gm-ex-904\n` |
| gm-ex-905 | REJECTED | failed-tests | `Сошлось\n` | `INTENTIONALLY_WRONG_gm-ex-905\n` |
| gm-ex-906 | REJECTED | failed-tests | `Прямо 5.0, по улицам 7\n` | `INTENTIONALLY_WRONG_gm-ex-906\n` |
| gm-ex-907 | REJECTED | failed-tests | `-3 6\n` | `INTENTIONALLY_WRONG_gm-ex-907\n` |
| gm-ex-908 | REJECTED | failed-tests | `1.60 1.80\n` | `INTENTIONALLY_WRONG_gm-ex-908\n` |
| gm-ex-909 | REJECTED | failed-tests | `7\n` | `INTENTIONALLY_WRONG_gm-ex-909\n` |
| gm-ex-910 | REJECTED | failed-tests | `1.56\n` | `INTENTIONALLY_WRONG_gm-ex-910\n` |
| gm-ex-911 | REJECTED | failed-tests | `Высота 1.0, двери открыть\n` | `INTENTIONALLY_WRONG_gm-ex-911\n` |
| gm-ex-912 | REJECTED | failed-tests | `-175\n` | `INTENTIONALLY_WRONG_gm-ex-912\n` |
| gm-ex-913 | REJECTED | failed-tests | `-30 -15 0 15 30\n` | `INTENTIONALLY_WRONG_gm-ex-913\n` |
| gm-ex-914 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_gm-ex-914\n` |
| gm-ex-915 | REJECTED | failed-tests | `впереди слева\nразворот\n` | `INTENTIONALLY_WRONG_gm-ex-915\n` |
| gm-ex-916 | REJECTED | failed-tests | `3 7\n` | `INTENTIONALLY_WRONG_gm-ex-916\n` |
| gm-ex-917 | REJECTED | failed-tests | `1\n` | `INTENTIONALLY_WRONG_gm-ex-917\n` |
| gm-ex-918 | REJECTED | failed-tests | `3.0 4.0\n` | `INTENTIONALLY_WRONG_gm-ex-918\n` |
| gm-ex-919 | REJECTED | failed-tests | `6.0 10.0\n` | `INTENTIONALLY_WRONG_gm-ex-919\n` |
| gm-ex-920 | REJECTED | failed-tests | `5.0 3.0\n` | `INTENTIONALLY_WRONG_gm-ex-920\n` |
| gm-ex-921 | REJECTED | failed-tests | `4 5 9\n` | `INTENTIONALLY_WRONG_gm-ex-921\n` |
| gm-ex-922 | REJECTED | failed-tests | `True\n` | `INTENTIONALLY_WRONG_gm-ex-922\n` |
| gm-ex-923 | REJECTED | failed-tests | `9.0 13.0\n` | `INTENTIONALLY_WRONG_gm-ex-923\n` |
| gm-ex-924 | REJECTED | failed-tests | `30\n` | `INTENTIONALLY_WRONG_gm-ex-924\n` |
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
| jun-ex-042 | REJECTED | failed-tests | `tea        50\ncocoa      90\nsoup      150\n` | `INTENTIONALLY_WRONG_jun-ex-042\n` |
| jun-ex-043 | REJECTED | failed-tests | `66.7\n` | `INTENTIONALLY_WRONG_jun-ex-043\n` |
| jun-ex-044 | REJECTED | failed-tests | `REN\nFREE\nSAM\n` | `INTENTIONALLY_WRONG_jun-ex-044\n` |
| jun-ex-045 | REJECTED | failed-tests | `GO\nSLOW\nSTOP\n` | `INTENTIONALLY_WRONG_jun-ex-045\n` |
| jun-ex-046 | REJECTED | failed-tests | `Aster. Night Maps, 1987\n` | `INTENTIONALLY_WRONG_jun-ex-046\n` |
| jun-ex-047 | REJECTED | failed-tests | `#####\n#...#\n#####\n` | `INTENTIONALLY_WRONG_jun-ex-047\n` |
| jun-ex-048 | REJECTED | failed-tests | `3\n` | `INTENTIONALLY_WRONG_jun-ex-048\n` |
| jun-ex-049 | REJECTED | failed-tests | `0 2\n2 0\n` | `INTENTIONALLY_WRONG_jun-ex-049\n` |
| jun-ex-050 | REJECTED | failed-tests | `1\n3\n7\n` | `INTENTIONALLY_WRONG_jun-ex-050\n` |
| jun-ex-051 | REJECTED | failed-tests | `tunnel\nbridge\nstation\n` | `INTENTIONALLY_WRONG_jun-ex-051\n` |
| jun-ex-052 | REJECTED | failed-tests | `lamp\nbooks\n1\n` | `INTENTIONALLY_WRONG_jun-ex-052\n` |
| jun-ex-053 | REJECTED | failed-tests | `SAVED 40\nBAD RESERVE\nSAVED 0\n` | `INTENTIONALLY_WRONG_jun-ex-053\n` |
| jun-ex-054 | REJECTED | failed-tests | `pump: 3\nlamp: 2\ngate: 1\n` | `INTENTIONALLY_WRONG_jun-ex-054\n` |
| jun-ex-055 | REJECTED | failed-tests | `Bakery\nHill\n` | `INTENTIONALLY_WRONG_jun-ex-055\n` |
| jun-ex-056 | REJECTED | failed-tests | `08.01.2027\n` | `INTENTIONALLY_WRONG_jun-ex-056\n` |
| jun-ex-057 | REJECTED | failed-tests | `165\n` | `INTENTIONALLY_WRONG_jun-ex-057\n` |
| jun-ex-058 | REJECTED | failed-tests | `LATE 8\nOK 8\nBAD\n` | `INTENTIONALLY_WRONG_jun-ex-058\n` |
| asp-ex-001 | REJECTED | failed-tests | `GET /time\n200 OK\n06:40\n` | `INTENTIONALLY_WRONG_asp-ex-001\n` |
| asp-ex-002 | REJECTED | failed-tests | `GET /station\n200 OK\n{"name":"Полярная","tracks":4}\n` | `INTENTIONALLY_WRONG_asp-ex-002\n` |
| asp-ex-003 | REJECTED | failed-tests | `GET /trains/7\n200 OK\nПоезд 7\n\nGET /trains/12\n200 OK\nПоезд 12\n` | `INTENTIONALLY_WRONG_asp-ex-003\n` |
| asp-ex-004 | REJECTED | failed-tests | `GET /trains/7/cars/3\n200 OK\nПоезд 7, вагон 3\n\nGET /trains/7/cars/0\n404 Not Found\n` | `INTENTIONALLY_WRONG_asp-ex-004\n` |
| asp-ex-005 | REJECTED | failed-tests | `GET /tickets?to=Маяк\n200 OK\nБилетов: 1, куда: Маяк\n\nGET /tickets?to=Порт&count=4\n200 OK\nБилетов: 4, куда: Порт\n` | `INTENTIONALLY_WRONG_asp-ex-005\n` |
| asp-ex-006 | REJECTED | failed-tests | `POST /repairs\n200 OK\nНасос x2: 300\n` | `INTENTIONALLY_WRONG_asp-ex-006\n` |
| asp-ex-007 | REJECTED | failed-tests | `GET /books/1\n200 OK\n"Лоция"\n\nGET /books/5\n404 Not Found\n` | `INTENTIONALLY_WRONG_asp-ex-007\n` |
| asp-ex-008 | REJECTED | failed-tests | `DELETE /loans/1\n204 No Content\n\nDELETE /loans/1\n404 Not Found\n` | `INTENTIONALLY_WRONG_asp-ex-008\n` |
| asp-ex-009 | REJECTED | failed-tests | `PUT /menu/2\n204 No Content\n\nGET /menu/2\n200 OK\n{"name":"Какао","price":65}\n` | `INTENTIONALLY_WRONG_asp-ex-009\n` |
| asp-ex-010 | REJECTED | failed-tests | `POST /tables\n201 Created\nLocation: /tables/2\n{"id":2,"seats":4}\n\nGET /tables\n200 OK\n[{"id":1,"seats":2},{"id":2,"seats":4}]\n` | `INTENTIONALLY_WRONG_asp-ex-010\n` |
| asp-ex-011 | REJECTED | failed-tests | `GET /a\nЗапрос 1: /a\n200 OK\nA\n\nGET /b\nЗапрос 2: /b\n200 OK\nB\n` | `INTENTIONALLY_WRONG_asp-ex-011\n` |
| asp-ex-012 | REJECTED | failed-tests | `GET /trains\n503 Service Unavailable\nЗакрыто на осмотр\n` | `INTENTIONALLY_WRONG_asp-ex-012\n` |
| asp-ex-013 | REJECTED | failed-tests | `GET /clock\n200 OK\n06:40\n` | `INTENTIONALLY_WRONG_asp-ex-013\n` |
| asp-ex-014 | REJECTED | failed-tests | `GET /total/tea?count=2\n200 OK\n60\n` | `INTENTIONALLY_WRONG_asp-ex-014\n` |
| asp-ex-015 | REJECTED | failed-tests | `GET /\n200 OK\nГость номер 1\n\nGET /\n200 OK\nГость номер 2\n` | `INTENTIONALLY_WRONG_asp-ex-015\n` |
| asp-ex-016 | REJECTED | failed-tests | `GET /hello\n200 OK\nПривет, Мира!\n\nGET /hello\n200 OK\nПривет, Кай!\n` | `INTENTIONALLY_WRONG_asp-ex-016\n` |
| asp-ex-017 | REJECTED | failed-tests | `GET /\n200 OK\nПолярная\n` | `INTENTIONALLY_WRONG_asp-ex-017\n` |
| asp-ex-018 | REJECTED | failed-tests | `GET /price/2\n200 OK\n60\n` | `INTENTIONALLY_WRONG_asp-ex-018\n` |
| asp-ex-019 | REJECTED | failed-tests | `POST /doors/5/open\ninfo: Дверь 5 открыта\n204 No Content\n` | `INTENTIONALLY_WRONG_asp-ex-019\n` |
| asp-ex-020 | REJECTED | failed-tests | `POST /pressure/4\ninfo: Давление 4\n200 OK\nok\n\nPOST /pressure/8\nwarn: Давление растёт: 8\n200 OK\nok\n` | `INTENTIONALLY_WRONG_asp-ex-020\n` |
| asp-ex-021 | REJECTED | failed-tests | `GET /api/lamps\n200 OK\n40 ламп\n\nGET /api/lamps/3\n200 OK\nЛампа 3\n` | `INTENTIONALLY_WRONG_asp-ex-021\n` |
| asp-ex-022 | REJECTED | failed-tests | `GET /archive/maps\n403 Forbidden\n\nGET /hours\n200 OK\nС девяти\n` | `INTENTIONALLY_WRONG_asp-ex-022\n` |
| asp-ex-023 | REJECTED | failed-tests | `GET /crew\n200 OK\n[{"name":"Рен","job":"механик"},{"name":"Сэм","job":"бариста"}]\n` | `INTENTIONALLY_WRONG_asp-ex-023\n` |
| asp-ex-024 | REJECTED | failed-tests | `POST /wallets\n200 OK\n{"owner":"Хитрец","balance":0}\n` | `INTENTIONALLY_WRONG_asp-ex-024\n` |
| asp-ex-025 | REJECTED | failed-tests | `POST /bookings\n200 OK\nМира: мест 2\n\nPOST /bookings\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["The Name field is required."],"Seats":["The field Seats must be between 1 and 8."]},"traceId":"request-2"}\n` | `INTENTIONALLY_WRONG_asp-ex-025\n` |
| asp-ex-026 | REJECTED | failed-tests | `POST /shifts\n200 OK\nСмена 9:00 до 18:00\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"End":["Конец раньше начала"]},"traceId":"request-2"}\n` | `INTENTIONALLY_WRONG_asp-ex-026\n` |
| asp-ex-027 | REJECTED | failed-tests | `GET /board\nfail: InvalidOperationException: Кабель 7 перегрызен\n500 Internal Server Error\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.6.1","title":"An error occurred while processing your request.","status":500,"traceId":"request-1"}\n` | `INTENTIONALLY_WRONG_asp-ex-027\n` |
| asp-ex-028 | REJECTED | failed-tests | `POST /cargo/80\n200 OK\nПогружено\n\nPOST /cargo/250\n422 Unprocessable Entity\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc4918#section-11.2","title":"Слишком тяжело","status":422,"detail":"Можно до 100 кг, а пришло 250"}\n` | `INTENTIONALLY_WRONG_asp-ex-028\n` |
| asp-ex-029 | REJECTED | failed-tests | `GET /trains\n200 OK\n[11,12,13]\n\nGET /trains?page=2\n200 OK\n[14,15,16]\n` | `INTENTIONALLY_WRONG_asp-ex-029\n` |
| asp-ex-030 | REJECTED | failed-tests | `GET /parts?max=100\n200 OK\n[{"id":1,"name":"Болт","price":40},{"id":3,"name":"Гайка","price":40},{"id":4,"name":"Лампа","price":100}]\n` | `INTENTIONALLY_WRONG_asp-ex-030\n` |
| asp-ex-031 | REJECTED | failed-tests | `GET /people/Кай/Волков\n200 OK\n{"name":"Кай Волков","first":"Кай","last":"Волков"}\n` | `INTENTIONALLY_WRONG_asp-ex-031\n` |
| asp-ex-032 | REJECTED | failed-tests | `GET /v1/price/4\n200 OK\n{"price":45}\n\nGET /v2/price/4\n200 OK\n{"amount":4550,"currency":"RUB"}\n` | `INTENTIONALLY_WRONG_asp-ex-032\n` |
| asp-ex-033 | REJECTED | failed-tests | `GET /pumps\n200 OK\n3 насоса\n\nGET /pumps/2\n200 OK\nНасос 2\n` | `INTENTIONALLY_WRONG_asp-ex-033\n` |
| asp-ex-034 | REJECTED | failed-tests | `POST /visits\n200 OK\nВизит 1\n\nPOST /visits\n200 OK\nВизит 2\n` | `INTENTIONALLY_WRONG_asp-ex-034\n` |
| asp-ex-035 | REJECTED | failed-tests | `GET /reports/1\n200 OK\nНасос гудит\n\nGET /reports/7\n404 Not Found\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Not Found","status":404,"traceId":"request-2"}\n` | `INTENTIONALLY_WRONG_asp-ex-035\n` |
| asp-ex-036 | REJECTED | failed-tests | `POST /shifts\n200 OK\nВера: 8 ч\n\nPOST /shifts\n400 Bad Request\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Name":["Нужно имя"],"Hours":["От 1 до 12 часов"]},"traceId":"request-2"}\n` | `INTENTIONALLY_WRONG_asp-ex-036\n` |
| asp-ex-037 | REJECTED | failed-tests | `GET /trains\n200 OK\nX-Served-By: North\nСевер, Юг\n` | `INTENTIONALLY_WRONG_asp-ex-037\n` |
| asp-ex-038 | REJECTED | failed-tests | `GET /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-1"}\n\nPOST /archive\n403 Forbidden\nContent-Type: application/problem+json; charset=utf-8\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.4","title":"Forbidden","status":403,"traceId":"request-2"}\n` | `INTENTIONALLY_WRONG_asp-ex-038\n` |
| asp-ex-039 | REJECTED | failed-tests | `GET /archive\n401 Unauthorized\nWWW-Authenticate: Bearer\n\nGET /\n200 OK\nОткрыто\n` | `INTENTIONALLY_WRONG_asp-ex-039\n` |
| asp-ex-040 | REJECTED | failed-tests | `POST /login?name=Мира\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nPOST /notes?text=проверить насос&author=Кай\n200 OK\nМира: проверить насос\n` | `INTENTIONALLY_WRONG_asp-ex-040\n` |
| asp-ex-041 | REJECTED | failed-tests | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n` | `INTENTIONALLY_WRONG_asp-ex-041\n` |
| asp-ex-042 | REJECTED | failed-tests | `POST /login?name=kai\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=L01pY3Jvc29m…; path=/; samesite=lax; httponly\n\nPOST /logout\n204 No Content\nSet-Cookie: .AspNetCore.Cookies=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; samesite=lax; httponly\n\nGET /me\n401 Unauthorized\nLocation: http://localhost/Account/Login?ReturnUrl=%2Fme\n` | `INTENTIONALLY_WRONG_asp-ex-042\n` |
| asp-ex-043 | REJECTED | failed-tests | `GET /read?token=e30.eyJzdWIiOiJ2ZXJhIn0.x\n200 OK\n{"sub":"vera"}\n` | `INTENTIONALLY_WRONG_asp-ex-043\n` |
| asp-ex-044 | REJECTED | failed-tests | `GET /enter?pass=kai:900\n200 OK\nkai\n\nGET /enter?pass=kai:800\n401 Unauthorized\n` | `INTENTIONALLY_WRONG_asp-ex-044\n` |
| asp-ex-045 | REJECTED | failed-tests | `POST /login?role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /safe\n403 Forbidden\n` | `INTENTIONALLY_WRONG_asp-ex-045\n` |
| asp-ex-046 | REJECTED | failed-tests | `POST /login?name=kai\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nGET /letters/1\n404 Not Found\n` | `INTENTIONALLY_WRONG_asp-ex-046\n` |
| asp-ex-047 | REJECTED | failed-tests | `GET /menu\n200 OK\nAccess-Control-Allow-Origin: https://app.horizon.example\nЧай, какао\n` | `INTENTIONALLY_WRONG_asp-ex-047\n` |
| asp-ex-048 | REJECTED | failed-tests | `OPTIONS /lamps/3\n204 No Content\nAccess-Control-Allow-Origin: https://horizon.example\nAccess-Control-Allow-Methods: PUT\n\nPUT /lamps/3\n200 OK\nAccess-Control-Allow-Origin: https://horizon.example\nЛампа 3 горит\n` | `INTENTIONALLY_WRONG_asp-ex-048\n` |
| asp-ex-049 | REJECTED | failed-tests | `GET /routes/3\nсчитаю 3\n200 OK\nМаршрут 3: 36 минут\n\nGET /routes/3\n200 OK\nМаршрут 3: 36 минут\n` | `INTENTIONALLY_WRONG_asp-ex-049\n` |
| asp-ex-050 | REJECTED | failed-tests | `GET /menu\n200 OK\ntea\n\nPOST /menu/cocoa\n204 No Content\n\nGET /menu\n200 OK\ntea, cocoa\n` | `INTENTIONALLY_WRONG_asp-ex-050\n` |
| asp-ex-051 | REJECTED | failed-tests | `POST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n401 Unauthorized\n\nPOST /login\n429 Too Many Requests\n` | `INTENTIONALLY_WRONG_asp-ex-051\n` |
| asp-ex-052 | REJECTED | failed-tests | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\nRetry-After: 60\nЛифт понял, жди\n` | `INTENTIONALLY_WRONG_asp-ex-052\n` |
| asp-ex-053 | REJECTED | failed-tests | `POST /prints/map\n202 Accepted\nLocation: /prints\n\nGET /prints\n200 OK\n["map напечатан"]\n` | `INTENTIONALLY_WRONG_asp-ex-053\n` |
| asp-ex-054 | REJECTED | failed-tests | `POST /letters/bad\nwarn: Пропущено: bad\n202 Accepted\n\nPOST /letters/hello\ninfo: Отправлено: hello\n202 Accepted\n` | `INTENTIONALLY_WRONG_asp-ex-054\n` |
| asp-ex-055 | REJECTED | failed-tests | `GET /weather\n200 OK\nПогоды нет, зато есть какао\n` | `INTENTIONALLY_WRONG_asp-ex-055\n` |
| asp-ex-056 | REJECTED | failed-tests | `GET /way/port/north\n200 OK\nкарта для http://maps.example/routes/port/north\n` | `INTENTIONALLY_WRONG_asp-ex-056\n` |
| asp-ex-057 | REJECTED | failed-tests | `POST /found/зонт\n204 No Content\n\nGET /found\n200 OK\n[{"id":1,"name":"зонт"}]\n` | `INTENTIONALLY_WRONG_asp-ex-057\n` |
| asp-ex-058 | REJECTED | failed-tests | `POST /trains\n201 Created\nLocation: /trains/1\n{"id":1,"name":"Синица","seats":60}\n` | `INTENTIONALLY_WRONG_asp-ex-058\n` |
| asp-ex-059 | REJECTED | failed-tests | `GET /tickets?max=100\n200 OK\n["Порт","Маяк"]\n` | `INTENTIONALLY_WRONG_asp-ex-059\n` |
| asp-ex-060 | REJECTED | failed-tests | `GET /trains?city=Порт\n200 OK\n["Синица","Сова"]\n\nGET /trains?city=Порт&minSeats=50\n200 OK\n["Синица"]\n\nGET /trains\n200 OK\n["Синица","Сова","Чайка"]\n` | `INTENTIONALLY_WRONG_asp-ex-060\n` |
| asp-ex-061 | REJECTED | failed-tests | `DELETE /menu/2\n204 No Content\n\nGET /menu\n200 OK\n["какао"]\n` | `INTENTIONALLY_WRONG_asp-ex-061\n` |
| asp-ex-062 | REJECTED | failed-tests | `POST /sale/10\n200 OK\n2\n\nGET /menu\n200 OK\n["какао: 30","суп: 72","пирог: 90"]\n` | `INTENTIONALLY_WRONG_asp-ex-062\n` |
| asp-ex-063 | REJECTED | failed-tests | `GET /trains/1\n200 OK\n{"name":"Синица","seats":[40,20]}\n` | `INTENTIONALLY_WRONG_asp-ex-063\n` |
| asp-ex-064 | REJECTED | failed-tests | `POST /lines/1/stops\n201 Created\nLocation: /stops/1\n\nGET /lines\n200 OK\n[{"name":"Красная","stops":["Порт"]},{"name":"Синяя","stops":[]}]\n` | `INTENTIONALLY_WRONG_asp-ex-064\n` |
| asp-ex-065 | REJECTED | failed-tests | `GET /board\nЗапросов к базе: 1\n200 OK\n["Синица: 2","Сова: 1"]\n` | `INTENTIONALLY_WRONG_asp-ex-065\n` |
| asp-ex-066 | REJECTED | failed-tests | `GET /names?ids=1&ids=3\n200 OK\n{"1":"Зоя","3":"Лада"}\n` | `INTENTIONALLY_WRONG_asp-ex-066\n` |
| asp-ex-067 | REJECTED | failed-tests | `POST /tickets/7A\n204 No Content\n\nPOST /tickets/7A\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Место занято"\n` | `INTENTIONALLY_WRONG_asp-ex-067\n` |
| asp-ex-068 | REJECTED | failed-tests | `POST /trains/Синица/Repair\n204 No Content\n\nGET /raw\n200 OK\n["Синица: Repair"]\n` | `INTENTIONALLY_WRONG_asp-ex-068\n` |
| asp-ex-069 | REJECTED | failed-tests | `POST /migrate\n200 OK\n["20270110090000_CreateParts"]\n` | `INTENTIONALLY_WRONG_asp-ex-069\n` |
| asp-ex-070 | REJECTED | failed-tests | `POST /to/UniqueName\n204 No Content\n\nGET /indexes\n200 OK\n["IX_Trains_Name, уникальный: 1"]\n` | `INTENTIONALLY_WRONG_asp-ex-070\n` |
| asp-ex-071 | REJECTED | failed-tests | `POST /cups/take\n204 No Content\n\nPOST /cups/take\n409 Conflict\n"Кружек нет"\n\nGET /cups\n200 OK\n0\n` | `INTENTIONALLY_WRONG_asp-ex-071\n` |
| asp-ex-072 | REJECTED | failed-tests | `POST /pour?from=1&to=2&amount=20\n409 Conflict\n"Столько не нальёшь"\n\nGET /flasks\n200 OK\n[8,1]\n` | `INTENTIONALLY_WRONG_asp-ex-072\n` |
| asp-ex-073 | REJECTED | failed-tests | `GET /desk?age=12\n200 OK\nКасса: 40\n\nGET /app?age=12\n200 OK\nПриложение: 40\n` | `INTENTIONALLY_WRONG_asp-ex-073\n` |
| asp-ex-074 | REJECTED | failed-tests | `POST /trips/1/book\n204 No Content\n\nPOST /trips/1/book\n409 Conflict\n"Мест нет"\n` | `INTENTIONALLY_WRONG_asp-ex-074\n` |
| asp-ex-901 | REJECTED | failed-tests | `GET /north\n200 OK\nСевер: путь 2\n\nGET /south\n200 OK\nЮг: путь 5\n` | `INTENTIONALLY_WRONG_asp-ex-901\n` |
| asp-ex-902 | REJECTED | failed-tests | `GET /doors/5\n200 OK\nСлужебная дверь 5\n\nGET /doors/north\n200 OK\nЗал: north\n` | `INTENTIONALLY_WRONG_asp-ex-902\n` |
| asp-ex-903 | REJECTED | failed-tests | `POST /messages/4\n200 OK\n[4] Маяк: туман\n` | `INTENTIONALLY_WRONG_asp-ex-903\n` |
| asp-ex-904 | REJECTED | failed-tests | `POST /cards\n201 Created\nLocation: /cards/3\n{"id":3,"name":"Кай"}\n\nPOST /cards\n409 Conflict\n` | `INTENTIONALLY_WRONG_asp-ex-904\n` |
| asp-ex-905 | REJECTED | failed-tests | `POST /menu\n201 Created\nLocation: /menu/soup\n{"name":"soup","price":45}\n\nGET /menu\n200 OK\n[{"name":"tea","price":30},{"name":"soup","price":45},{"name":"cocoa","price":60}]\n` | `INTENTIONALLY_WRONG_asp-ex-905\n` |
| asp-ex-906 | REJECTED | failed-tests | `GET /depot\nвход\nвыход: 200\n200 OK\nПроходи\n\nGET /depot\nвход\nвыход: 401\n401 Unauthorized\n` | `INTENTIONALLY_WRONG_asp-ex-906\n` |
| asp-ex-907 | REJECTED | failed-tests | `GET /weather\n200 OK\nСпутник: ясно\n` | `INTENTIONALLY_WRONG_asp-ex-907\n` |
| asp-ex-908 | REJECTED | failed-tests | `GET /visit\n200 OK\nчайник 1, чашка 1 1, салфетки 1 2\n\nGET /visit\n200 OK\nчайник 1, чашка 2 2, салфетки 3 4\n` | `INTENTIONALLY_WRONG_asp-ex-908\n` |
| asp-ex-909 | REJECTED | failed-tests | `GET /load/70\n200 OK\nДержим 70 из 80\n\nGET /load/95\n400 Bad Request\n"Перегрузка: 95 из 80"\n` | `INTENTIONALLY_WRONG_asp-ex-909\n` |
| asp-ex-910 | REJECTED | failed-tests | `GET /ok\n200 OK\nok\n\nGET /busy\nfail: GET /busy: 503\n503 Service Unavailable\n` | `INTENTIONALLY_WRONG_asp-ex-910\n` |
| asp-ex-911 | REJECTED | failed-tests | `GET /shelves/12\n200 OK\nПолка 12\n\nGET /shelves/13\n404 Not Found\n` | `INTENTIONALLY_WRONG_asp-ex-911\n` |
| asp-ex-912 | REJECTED | failed-tests | `GET /public\n200 OK\n[{"name":"kai","deck":3},{"name":"iona","deck":1}]\n\nGET /service/iona\n200 OK\n{"name":"iona","phone":"555-02"}\n` | `INTENTIONALLY_WRONG_asp-ex-912\n` |
| asp-ex-913 | REJECTED | failed-tests | `POST /requests\n400 Bad Request\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1","title":"One or more validation errors occurred.","status":400,"errors":{"Count":["The field Count must be between 1 and 50."]},"traceId":"request-1"}\n\nPOST /requests\n200 OK\nВыдано: 2\n` | `INTENTIONALLY_WRONG_asp-ex-913\n` |
| asp-ex-914 | REJECTED | failed-tests | `GET /tickets/9\n404 Not Found\nContent-Type: application/problem+json\n{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.5","title":"Не нашли","status":404,"traceId":"request-1"}\n\nGET /tickets/1\n200 OK\nОкно, вагон 3\n` | `INTENTIONALLY_WRONG_asp-ex-914\n` |
| asp-ex-915 | REJECTED | failed-tests | `GET /books?search=суп\n200 OK\n{"items":["Большой суп","Суп за час"],"total":3}\n\nGET /books?search=суп&page=2\n200 OK\n{"items":["Суп на неделю"],"total":3}\n` | `INTENTIONALLY_WRONG_asp-ex-915\n` |
| asp-ex-916 | REJECTED | failed-tests | `GET /v1/exit\n200 OK\nX-Sunset: 2027-06-01\nВыход\n\nGET /v2/exit\n200 OK\nК поездам\n` | `INTENTIONALLY_WRONG_asp-ex-916\n` |
| asp-ex-917 | REJECTED | failed-tests | `POST /lights/hall/on\n204 No Content\n\nGET /lights/hall\n200 OK\nhall: горит\n` | `INTENTIONALLY_WRONG_asp-ex-917\n` |
| asp-ex-918 | REJECTED | failed-tests | `POST /reports\n201 Created\nLocation: http://localhost/reports/5\n{"id":5,"text":"Срочно"}\n\nGET /reports/5\n200 OK\n{"id":5,"text":"Срочно"}\n` | `INTENTIONALLY_WRONG_asp-ex-918\n` |
| asp-ex-919 | REJECTED | failed-tests | `GET /forecast/port\nстарт 1\nфиниш 1\n200 OK\nport: ясно\n` | `INTENTIONALLY_WRONG_asp-ex-919\n` |
| asp-ex-920 | REJECTED | failed-tests | `GET /hello\n200 OK\nПривет\n\nGET /pipes\n401 Unauthorized\nWWW-Authenticate: Bearer\n` | `INTENTIONALLY_WRONG_asp-ex-920\n` |
| asp-ex-921 | REJECTED | failed-tests | `POST /register\n204 No Content\n\nPOST /login\n204 No Content\n\nGET /leak\n200 OK\nОдни каракули\n` | `INTENTIONALLY_WRONG_asp-ex-921\n` |
| asp-ex-922 | REJECTED | failed-tests | `GET /enter?pass=chief.o\n401 Unauthorized\n\nPOST /pass/vera\n200 OK\n{"pass":"vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4","signature":"b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4"}\n\nGET /enter?pass=vera.b_YpkmjIoviLAxtScH_Yx8zCo2B66Sp7f5zkRAhHjn4\n200 OK\nПроходи, vera\n` | `INTENTIONALLY_WRONG_asp-ex-922\n` |
| asp-ex-923 | REJECTED | failed-tests | `POST /login?name=kai&role=mechanic\n200 OK\n{"tokenType":"Bearer","accessToken":"L01pY3Jvc29m…","expiresIn":3600,"refreshToken":"L01pY3Jvc29m…"}\n\nDELETE /requests/1\n404 Not Found\n\nDELETE /requests/2\n204 No Content\n` | `INTENTIONALLY_WRONG_asp-ex-923\n` |
| asp-ex-924 | REJECTED | failed-tests | `GET /weather\n200 OK\nAccess-Control-Allow-Origin: *\nясно\n\nDELETE /alarms/1\n204 No Content\n` | `INTENTIONALLY_WRONG_asp-ex-924\n` |
| asp-ex-925 | REJECTED | failed-tests | `GET /board?lang=ru\n200 OK\nru: сварено 1\n\nGET /board?lang=ru\n200 OK\nru: сварено 1\n` | `INTENTIONALLY_WRONG_asp-ex-925\n` |
| asp-ex-926 | REJECTED | failed-tests | `POST /lift\n200 OK\nЕду\n\nPOST /lift\n200 OK\nЕду\n\nPOST /lift\n429 Too Many Requests\n\nPOST /lift\n200 OK\nЕду\n` | `INTENTIONALLY_WRONG_asp-ex-926\n` |
| asp-ex-927 | REJECTED | failed-tests | `POST /repairs/kettle\n202 Accepted\nLocation: /repairs/kettle\n\nGET /repairs/kettle\n200 OK\nготово\n` | `INTENTIONALLY_WRONG_asp-ex-927\n` |
| asp-ex-928 | REJECTED | failed-tests | `GET /weather\nwarn: Попытка 1 не удалась\nwarn: Попытка 2 не удалась\n200 OK\nясно\n` | `INTENTIONALLY_WRONG_asp-ex-928\n` |
| asp-ex-929 | REJECTED | failed-tests | `POST /parts\n201 Created\nLocation: /parts/1\n{"id":1,"name":"болт","count":40}\n\nGET /parts/1\n200 OK\n{"id":1,"name":"болт","count":40}\n\nGET /parts/2\n404 Not Found\n` | `INTENTIONALLY_WRONG_asp-ex-929\n` |
| asp-ex-930 | REJECTED | failed-tests | `GET /cards?day=вторник&page=1\n200 OK\n{"total":3,"items":[{"title":"Маяк","pages":9},{"title":"Билет","pages":2}]}\n` | `INTENTIONALLY_WRONG_asp-ex-930\n` |
| asp-ex-931 | REJECTED | failed-tests | `PATCH /menu/1\n200 OK\n{"id":1,"name":"какао","price":35}\n\nGET /menu\n200 OK\n[{"id":1,"name":"какао","price":35},{"id":2,"name":"суп","price":70}]\n` | `INTENTIONALLY_WRONG_asp-ex-931\n` |
| asp-ex-932 | REJECTED | failed-tests | `GET /board\n200 OK\n[{"name":"Красная","count":1,"first":"Порт"},{"name":"Синяя","count":2,"first":"Депо"},{"name":"Старая","count":0,"first":null}]\n` | `INTENTIONALLY_WRONG_asp-ex-932\n` |
| asp-ex-933 | REJECTED | failed-tests | `GET /summary\nЗапросов к базе: 1\n200 OK\n[{"name":"Маяк","guests":2,"bags":5},{"name":"Порт","guests":1,"bags":1}]\n` | `INTENTIONALLY_WRONG_asp-ex-933\n` |
| asp-ex-934 | REJECTED | failed-tests | `POST /keys/7\n204 No Content\n\nPOST /keys/7\nfail: DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n409 Conflict\n"Такого ключа быть не может"\n\nGET /keys\n200 OK\n[7]\n` | `INTENTIONALLY_WRONG_asp-ex-934\n` |
| asp-ex-935 | REJECTED | failed-tests | `POST /migrate\n204 No Content\n\nGET /floors\n200 OK\n[{"id":1,"name":"Депо","height":3},{"id":2,"name":"Чердак","height":2}]\n` | `INTENTIONALLY_WRONG_asp-ex-935\n` |
| asp-ex-936 | REJECTED | failed-tests | `PUT /seats/1\n200 OK\n{"id":1,"owner":"Марк","version":2}\n\nPUT /seats/1\n409 Conflict\n"Место уже занял Марк"\n` | `INTENTIONALLY_WRONG_asp-ex-936\n` |
| asp-ex-937 | REJECTED | failed-tests | `POST /tickets/1/refund\n200 OK\n100\n\nPOST /tickets/2/refund\n200 OK\n50\n\nGET /tickets\n200 OK\n[3,4]\n` | `INTENTIONALLY_WRONG_asp-ex-937\n` |

Итог: **691/691** неверных вариантов отклонено.

Повторить: `npm run content:verify-wasm`.