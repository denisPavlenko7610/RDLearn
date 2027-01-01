# Вопросы собеседований по основам программирования, командной строке и Computer Science · CF-3519

Срез на 01.01.2027. В 54 уроках из манифестов проверено покрытие 63 вопросов.
Вопросы составлены по темам открытых подборок. Частота на реальных собеседованиях не измерялась.

| Курс | Уроков | Вопросов | Закрыт | Частично | Нет |
|---|---:|---:|---:|---:|---:|
| Введение в программирование | 37 | 23 | 19 | 2 | 2 |
| Командная строка | 15 | 23 | 17 | 4 | 2 |
| Computer Science | 2 | 17 | 4 | 0 | 13 |
| Всего | 54 | 63 | 40 | 6 | 17 |

## Как читать карту

Оценка относится к конкретному курсу, включая его черновики. Как в [карте C#](CF-3512-csharp-interviews.md),
«закрыт» означает, что из объяснения или примера можно вывести ответ. «Частично» указывает, какого различия не хватает.
«Нет» означает отсутствие объяснения в этом курсе. В таких строках ссылка ведёт к ближайшему уроку или плановой теме.
Номер уровня взят из [порядка модулей](../content/levels.json) или из программы для будущей темы.
Первый уровень — основы, второй — уверенное понимание, третий — глубокое понимание.
Команды относятся к Bash и утилитам Linux. Карта не оценивает поддержку команд в симуляторе.

## Источники тем

Буквы указывают подборку, цифры после них — номер вопроса, если он однозначен.

- [T · TestGorilla](https://www.testgorilla.com/blog/programming-skills-interview-questions/) — алгоритмы, декомпозиция, тестирование, имена и значения.
- [S · Springboard](https://www.springboard.com/blog/software-engineering/coding-programming-interview-questions/) — выполнение программ, ошибки, блок-схемы и циклы.
- [H · Sherlock](https://www.sherlock.sh/interview-questions/linux-commands-interview-questions) — пути, чтение, обработка текста и права.
- [B · Tarmac](https://gettarmac.com/interview-questions/linux-command-line-toolkit-interview-questions) — конвейеры и коды завершения.
- [D · DevsUnite](https://devsunite.com/guides/technical-interview-questions-for-freshers) — структуры данных, алгоритмы, процессы и сеть.
- [O · GeeksforGeeks](https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/) — устройство ОС и памяти.
- [I · Senior Stack](https://senior-stack.uz/Roadmap/Programming/language-internals/data-representation-and-numerics/01-integer-representation-and-overflow/interview/) — целые числа и переполнение.

## Введение в программирование

| Вопрос | Уровень | Урок или тема | Итог | Сверка |
|---|---:|---|---|---|
| Как превратить пожелание в последовательность команд, которую можно выполнить без догадок? | 1 | [intro-lesson-001](../content/courses/foundations/intro/intro-lesson-001/lesson.md) | закрыт | S |
| Что происходит с программой при запуске и где лежат рабочие данные? | 1 | [intro-lesson-002](../content/courses/foundations/intro/intro-lesson-002/lesson.md) | закрыт | T |
| По каким признакам можно отличить алгоритм от неопределённого совета? | 1 | [intro-lesson-003](../content/courses/foundations/intro/intro-lesson-003/lesson.md) | закрыт | T, S |
| Как по блок-схеме определить, где расходятся ветви и при каком условии завершится цикл? | 1 | [intro-lesson-003](../content/courses/foundations/intro/intro-lesson-003/lesson.md) | частично. Есть пошаговый алгоритм, но нет правил чтения развилки и обратной стрелки. CF-3797 | S |
| Почему одинаковое действие можно выразить на разных языках и что ограничивает запись? | 1 | [intro-lesson-004](../content/courses/foundations/intro/intro-lesson-004/lesson.md) | закрыт | S |
| На каком этапе компилятор и интерпретатор переводят исходные команды? | 1 | [intro-lesson-005](../content/courses/foundations/intro/intro-lesson-005/lesson.md) | закрыт | S |
| Как отличить ошибку синтаксиса от сбоя во время работы и неверного результата? | 1 | [intro-lesson-005](../content/courses/foundations/intro/intro-lesson-005/lesson.md), [intro-lesson-018](../content/courses/foundations/intro/intro-lesson-018/lesson.md) | закрыт | S |
| Сколько различных комбинаций дают восемь бит и как прочитать двоичную запись? | 1 | [intro-lesson-006](../content/courses/foundations/intro/intro-lesson-006/lesson.md) | закрыт | I |
| Почему присваивание нового числа одной переменной не меняет вторую, в которую скопировали её прежнее значение? | 1 | [intro-lesson-010](../content/courses/foundations/intro/intro-lesson-010/lesson.md) | закрыт | T |
| Почему имя может выглядеть допустимым, но совпадать с зарезервированным словом? | 1 | [intro-lesson-010](../content/courses/foundations/intro/intro-lesson-010/lesson.md), [intro-lesson-004](../content/courses/foundations/intro/intro-lesson-004/lesson.md) | нет. Объяснены имена и синтаксис, но не запрет на служебные слова. CF-3798 | T, S |
| Чем запрет менять значение константы отличается от договорённости не менять переменную? | 1 | [intro-lesson-010](../content/courses/foundations/intro/intro-lesson-010/lesson.md) | нет. Константы отдельно не разобраны. CF-3799 | S |
| Как проверить условие на самой границе диапазона и при сочетании И с ИЛИ? | 1 | [intro-lesson-011](../content/courses/foundations/intro/intro-lesson-011/lesson.md), [intro-lesson-012](../content/courses/foundations/intro/intro-lesson-012/lesson.md) | закрыт | T, S |
| Когда лучше задать число повторов заранее, а когда ждать выполнения условия? | 1 | [intro-lesson-013](../content/courses/foundations/intro/intro-lesson-013/lesson.md) | закрыт | S |
| Как посчитать число выполнений внутреннего шага двух вложенных циклов? | 1 | [intro-lesson-013](../content/courses/foundations/intro/intro-lesson-013/lesson.md) | закрыт | S |
| Чем переданные функции данные отличаются от результата, который она возвращает? | 1 | [intro-lesson-015](../content/courses/foundations/intro/intro-lesson-015/lesson.md) | закрыт | S |
| Как один класс позволяет хранить разные данные у двух объектов? | 1 | [intro-lesson-037](../content/courses/foundations/intro/intro-lesson-037/lesson.md) | закрыт | D13 |
| Как разбить задачу сверху вниз и подобрать проверяемый пример до написания кода? | 2 | [intro-lesson-016](../content/courses/foundations/intro/intro-lesson-016/lesson.md) | закрыт | T |
| Какими шагами можно сузить место ошибки после её воспроизведения? | 2 | [intro-lesson-018](../content/courses/foundations/intro/intro-lesson-018/lesson.md) | закрыт | S |
| Почему для проверки обработки списка нужны пустой, одиночный и обычный входы? | 2 | [intro-lesson-019](../content/courses/foundations/intro/intro-lesson-019/lesson.md) | закрыт | T |
| Почему поиск делением пополам требует порядка и как меняется число проверок? | 2 | [intro-lesson-020](../content/courses/foundations/intro/intro-lesson-020/lesson.md), [intro-lesson-021](../content/courses/foundations/intro/intro-lesson-021/lesson.md) | закрыт | D5 |
| Зачем при оценке роста работы считать операции вместо секунд на одном компьютере? | 2 | [intro-lesson-021](../content/courses/foundations/intro/intro-lesson-021/lesson.md) | закрыт | D1 |
| Какие обязанности при запуске нескольких программ берёт на себя операционная система? | 2 | [intro-lesson-022](../content/courses/foundations/intro/intro-lesson-022/lesson.md) | закрыт | O16 |
| Как отличить отсутствующее значение NULL от пустой строки и числового нуля? | 2 | [intro-lesson-026](../content/courses/foundations/intro/intro-lesson-026/lesson.md) | частично. Есть ограничение NOT NULL, нет сопоставления трёх значений. CF-3800 | T |

## Командная строка

| Вопрос | Уровень | Урок или тема | Итог | Сверка |
|---|---:|---|---|---|
| Как отличить окно терминала от программы, которая разбирает введённую строку? | 1 | [cli-lesson-001](../content/courses/foundations/command-line/cli-lesson-001/lesson.md) | закрыт | H1 |
| Как текущий каталог меняет смысл относительного пути и что покажет pwd? | 1 | [cli-lesson-002](../content/courses/foundations/command-line/cli-lesson-002/lesson.md), [cli-lesson-003](../content/courses/foundations/command-line/cli-lesson-003/lesson.md) | закрыт | H3 |
| Почему оболочка принимает путь с пробелом за два аргумента и как сохранить его целиком? | 1 | [cli-lesson-003](../content/courses/foundations/command-line/cli-lesson-003/lesson.md) | закрыт | H4 |
| Почему обычный список файлов может пропустить имя с точкой в начале? | 1 | [cli-lesson-002](../content/courses/foundations/command-line/cli-lesson-002/lesson.md) | нет. Нет правила для имён с начальной точкой. CF-3801 | H5 |
| Как создать сразу несколько недостающих уровней каталога? | 1 | [cli-lesson-004](../content/courses/foundations/command-line/cli-lesson-004/lesson.md) | закрыт | H6 |
| Что произойдёт с содержимым и временем изменения существующего файла при повторном touch? | 1 | [cli-lesson-004](../content/courses/foundations/command-line/cli-lesson-004/lesson.md) | частично. Пример создаёт пустой файл, повторный вызов не разобран. CF-3802 | H7 |
| Чем перемещение отличается от копирования и чем опасно совпадение имён в месте назначения? | 1 | [cli-lesson-004](../content/courses/foundations/command-line/cli-lesson-004/lesson.md) | закрыт | H8 |
| Как до удаления проверить, какие имена подходят под шаблон? | 1 | [cli-lesson-005](../content/courses/foundations/command-line/cli-lesson-005/lesson.md) | закрыт | H10 |
| Когда удобнее открыть файл в less, а когда достаточно нескольких последних строк? | 1 | [cli-lesson-006](../content/courses/foundations/command-line/cli-lesson-006/lesson.md) | закрыт | H11, H12 |
| Почему для текста с кириллицей подсчёт байтов и символов может дать разные результаты? | 1 | [cli-lesson-006](../content/courses/foundations/command-line/cli-lesson-006/lesson.md) | частично. Есть подсчёт строк, байты и символы не сопоставлены. CF-3803 | H13 |
| Как искать точную строку с точкой, чтобы точка не совпадала с произвольным символом? | 1 | [cli-lesson-007](../content/courses/foundations/command-line/cli-lesson-007/lesson.md) | частично. Есть фильтры строк, поиск фиксированного текста не разобран. CF-3804 | H14 |
| Как ограничить поиск обычными файлами с заданным шаблоном имени? | 1 | [cli-lesson-008](../content/courses/foundations/command-line/cli-lesson-008/lesson.md) | закрыт | H16 |
| Почему два одинаковых имени могут остаться в результате uniq и как этого избежать? | 1 | [cli-lesson-009](../content/courses/foundations/command-line/cli-lesson-009/lesson.md) | закрыт | H18 |
| Какой поток получает следующая команда в конвейере и куда уходят ошибки? | 1 | [cli-lesson-009](../content/courses/foundations/command-line/cli-lesson-009/lesson.md), [cli-lesson-010](../content/courses/foundations/command-line/cli-lesson-010/lesson.md) | закрыт | H21 |
| Как дописать вывод в существующий журнал, а ошибки записать отдельно? | 1 | [cli-lesson-010](../content/courses/foundations/command-line/cli-lesson-010/lesson.md) | закрыт | H22, H23 |
| Где найти краткую подсказку и полное описание параметров утилиты? | 2 | [cli-lesson-011](../content/courses/foundations/command-line/cli-lesson-011/lesson.md) | закрыт | H2 |
| Как код завершения определяет запуск следующей команды при успехе или ошибке? | 2 | [cli-lesson-012](../content/courses/foundations/command-line/cli-lesson-012/lesson.md) | закрыт | H27 |
| Почему успешная запись журнала может скрыть падение тестов в конвейере Bash? | 2 | [cli-lesson-012](../content/courses/foundations/command-line/cli-lesson-012/lesson.md) | закрыт | B |
| Как сделать переменную доступной запускаемой программе? | 2 | [cli-lesson-013](../content/courses/foundations/command-line/cli-lesson-013/lesson.md) | закрыт | H25 |
| Какую из двух одноимённых внешних программ выберет оболочка по PATH? | 2 | [cli-lesson-013](../content/courses/foundations/command-line/cli-lesson-013/lesson.md) | закрыт | H1 |
| Почему первый аргумент внутри скрипта нужно заключить в кавычки при передаче дальше? | 2 | [cli-lesson-014](../content/courses/foundations/command-line/cli-lesson-014/lesson.md) | закрыт | H24 |
| Чем право исполнения отличается для файла и каталога? | 2 | [cli-lesson-014](../content/courses/foundations/command-line/cli-lesson-014/lesson.md), [cli-lesson-015](../content/courses/foundations/command-line/cli-lesson-015/lesson.md) | частично. Есть запуск скрипта и проверка владельца, обход каталога не разобран. CF-3805 | H29 |
| Что станет с жёсткой и символической ссылками после удаления одного имени исходного файла? | 2 | [cli-lesson-015](../content/courses/foundations/command-line/cli-lesson-015/lesson.md) | нет. Оба вида ссылок отсутствуют. CF-3806 | H32 |

## Computer Science

В манифест включены только CSC-002 и CSC-013. В строках с меткой «план» даны номера из
[программы Computer Science](../content/courses/computer-science/101_COMPUTER_SCIENCE_COURSE.md#темы).
Вопрос в такой строке служит критерием приёмки соответствующей темы в существующей карточке.
Расширять вводные уроки ради этих вопросов не требуется. Для знакомства с темами уже доступны
[рост числа операций](../content/courses/foundations/intro/intro-lesson-021/lesson.md),
[поиск пополам](../content/courses/foundations/intro/intro-lesson-020/lesson.md) и
[передача пакетов](../content/courses/foundations/intro/intro-lesson-023/lesson.md).

| Вопрос | Уровень | Урок или тема | Итог | Сверка |
|---|---:|---|---|---|
| Как один байт с одинаковыми битами прочитать как положительное и как отрицательное число? | 1 | [csc-lesson-002](../content/courses/computer-science/basics/csc-lesson-002/lesson.md) | закрыт | I |
| Почему промежуточное вычисление может переполниться, хотя итог помещается в выбранный тип? | 1 | [csc-lesson-002](../content/courses/computer-science/basics/csc-lesson-002/lesson.md) | закрыт | I |
| Почему одинаковый номер корзины не означает, что ключи равны? | 1 | [csc-lesson-013](../content/courses/computer-science/basics/csc-lesson-013/lesson.md) | закрыт | D4 |
| Когда поиск в хеш-таблице приближается к последовательному перебору? | 1 | [csc-lesson-013](../content/courses/computer-science/basics/csc-lesson-013/lesson.md) | закрыт | D4 |
| Как отделить рост времени от роста дополнительной памяти на одном алгоритме? | 1 | CSC-012 · Сложность алгоритма (план) | нет · CF-3468 | D1 |
| Как меняется цена вставки в начало массива и связного списка, если первый узел уже известен? | 1 | CSC-045 · Массив и связный список (план) | нет · CF-3469 | D2 |
| Почему история отмены и очередь заявок возвращают элементы в разном порядке? | 1 | CSC-046 · Стек и очередь (план) | нет · CF-3469 | D3 |
| Как после сравнения с серединой сохранить диапазон, который ещё может содержать искомый ключ? | 1 | CSC-014 · Двоичный поиск (план) | нет · CF-3469 | D5 |
| Как проверить, сохраняет ли сортировка исходный порядок записей с одинаковым ключом? | 1 | CSC-047 · Сортировка (план) | нет · CF-3469 | D6 |
| Какие ресурсы общие у потоков одного процесса и что у каждого своё? | 1 | CSC-019 · Процессы и потоки (план) | нет · CF-3469 | D15, O4 |
| Когда поиск в ширину даст кратчайший путь, а обход в глубину может найти более длинный? | 2 | CSC-016 · Графы и поиск пути (план) | нет · CF-3470 | D8 |
| Зачем процессу виртуальные адреса и как страницы связаны с физической памятью? | 2 | CSC-042 · Виртуальная память (план) | нет · CF-3470 | D17, O8 |
| Как квант времени влияет на порядок выполнения трёх готовых процессов? | 2 | CSC-057 · Планировщик (план) | нет · CF-3470 | D18, O18 |
| Когда достаточно взаимного исключения, а когда нужен счётчик разрешений? | 2 | CSC-020 · Гонки и блокировки (план) | нет · CF-3470 | D19 |
| Как возникает цикл ожидания двух ресурсов и какое условие можно устранить? | 2 | CSC-021 · Взаимная блокировка (план) | нет · CF-3470 | D16 |
| Как требования к порядку доставки влияют на выбор транспорта для обновлений состояния? | 2 | CSC-067 · TCP и UDP (план) | нет · CF-3470 | D22 |
| Чем неиспользованное место внутри выделенного блока отличается от промежутков между блоками? | 3 | CSC-043 · Выделение памяти и фрагментация (план) | нет · CF-3471 | O24 |
