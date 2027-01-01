# Python на собеседовании · CF-3517

Срез на 01.01.2027. Из 66 вопросов курс закрывает 55, ещё 5 разобраны частично, для 6 объяснения нет.
В каталоге 70 уроков Python, 24 урока Python Web и 27 уроков анализа данных.
Вопросы отобраны по открытым подборкам и сформулированы для ситуаций из курса. Частоту на реальных собеседованиях не измеряли.

## Как читать карту

Уровень определён по модулям [каталога](../content/levels.json), а не по номеру урока.
В строке с несколькими ссылками уровень относится к первому уроку. Для экспертных тем пока нет курса.
Ссылки в этих строках ведут к предпосылкам, сами темы предназначены для будущего уровня.

«Закрыт» означает, что ответ следует из объяснения или разобранного примера. «Частично» означает, что в уроке есть
часть ответа, но отсутствует существенное различие. «Нет» означает, что механизм не разобран.
Упоминание в примере другого языка не засчитывалось. Учитывались и черновики. Карта не подтверждает публикацию уроков.
Подход соответствует [карте C#](CF-3512-csharp-interviews.md). Пробелы описаны в плане и каталоге задач.

## Источники тем

Цифры указывают номера вопросов на момент сверки. В материалах без нумерации ориентиром служит тема раздела.

- [G · GeeksforGeeks, Python](https://www.geeksforgeeks.org/python/python-interview-questions/) — операции, коллекции и функции.
- [T · Toptal](https://www.toptal.com/python/interview-questions) — области видимости, аргументы и окружение.
- [R · Real Python](https://realpython.com/python-coding-interview-tips/) — практические приёмы работы с коллекциями, генераторами и отладчиком.
- [D · DataCamp, Python](https://www.datacamp.com/blog/top-python-interview-questions-and-answers) — модель объектов, память и протоколы.
- [W · DataCamp, FastAPI](https://www.datacamp.com/blog/fastapi-interview-questions) — обработка запросов, зависимости и развёртывание.
- [P · DataCamp, pandas](https://www.datacamp.com/blog/top-python-pandas-interview-questions-and-answers) — индексы, соединения и агрегаты.
- [F · GeeksforGeeks, pandas](https://www.geeksforgeeks.org/pandas/pandas-interview-questions/) — чтение больших таблиц.

## Python

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Почему одно имя можно сначала связать со строкой, а потом с числом? | Основы | [py-lesson-002](../content/courses/python/basics/py-lesson-002/lesson.md) | закрыт | G3 |
| Чем отличаются результаты деления через / и // для двух целых? | Основы | [py-lesson-003](../content/courses/python/basics/py-lesson-003/lesson.md) | закрыт | G7 |
| Могут ли два списка быть равны по содержимому, но различаться при проверке is? | Основы | [py-lesson-005](../content/courses/python/basics/py-lesson-005/lesson.md) | закрыт | G6 |
| Когда цикл лучше завершить по условию, а когда достаточно обойти диапазон? | Основы | [py-lesson-008](../content/courses/python/basics/py-lesson-008/lesson.md), [py-lesson-009](../content/courses/python/basics/py-lesson-009/lesson.md) | закрыт | G12 |
| Как получить одновременно номер и элемент без ручного счётчика? | Основы | [py-lesson-008](../content/courses/python/basics/py-lesson-008/lesson.md) | закрыт | R |
| Как пропустить текущую запись, не прекращая обход остальных? | Основы | [py-lesson-010](../content/courses/python/basics/py-lesson-010/lesson.md) | закрыт | G13 |
| Что изменится в длине списка, если заменить append на extend для одного и того же кортежа? | Основы | [py-lesson-011](../content/courses/python/basics/py-lesson-011/lesson.md) | закрыт | G24 |
| Как удалить элемент по значению, а как извлечь его по позиции и сохранить? | Основы | [py-lesson-011](../content/courses/python/basics/py-lesson-011/lesson.md) | закрыт | G25 |
| Почему правка вложенной строки таблицы видна в копии и как получить независимые строки? | Основы | [py-lesson-011](../content/courses/python/basics/py-lesson-011/lesson.md) | закрыт | D10 |
| Как выбрать между кортежем координат и списком меняющихся остановок? | Основы | [py-lesson-012](../content/courses/python/basics/py-lesson-012/lesson.md), [py-lesson-011](../content/courses/python/basics/py-lesson-011/lesson.md) | закрыт | G31, D2 |
| Как прочитать отсутствующий ключ без KeyError и когда стоит сохранить значение в словаре? | Основы | [py-lesson-013](../content/courses/python/basics/py-lesson-013/lesson.md) | закрыт | D8, R |
| Когда группировка через defaultdict отличается от get и setdefault при чтении отсутствующего ключа? | Основы | [py-lesson-013](../content/courses/python/basics/py-lesson-013/lesson.md) | частично. Разобраны get и setdefault, фабрика defaultdict отсутствует. CF-3774 | D11, R |
| Для чего при подсчёте уникальных маршрутов хватит множества и когда понадобится словарь? | Основы | [py-lesson-014](../content/courses/python/basics/py-lesson-014/lesson.md), [py-lesson-013](../content/courses/python/basics/py-lesson-013/lesson.md) | закрыт | G9, R |
| Как изменится результат включения, если вместо одного выражения записать пару ключа и значения? | Основы | [py-lesson-015](../content/courses/python/basics/py-lesson-015/lesson.md) | закрыт | G26, G32, D5 |
| Почему сортировка переданного списка видна вызывающему коду, а работа с отсортированной копией нет? | Основы | [py-lesson-017](../content/courses/python/basics/py-lesson-017/lesson.md), [py-lesson-011](../content/courses/python/basics/py-lesson-011/lesson.md) | закрыт | G18 |
| Как собрать дополнительные позиционные и именованные аргументы в разные коллекции? | Основы | [py-lesson-018](../content/courses/python/basics/py-lesson-018/lesson.md) | закрыт | G17, T |
| В каком порядке Python ищет имя внутри вложенной функции, если оно не объявлено локально? | Основы | [py-lesson-019](../content/courses/python/basics/py-lesson-019/lesson.md) | закрыт | G19, G20, T |
| Какое внешнее имя меняет nonlocal и чем оно отличается от global? | Основы | [py-lesson-019](../content/courses/python/basics/py-lesson-019/lesson.md) | закрыт | G21, T |
| Как передать короткое правило сортировки в sorted и какие данные получает lambda? | Основы | [py-lesson-020](../content/courses/python/basics/py-lesson-020/lesson.md) | закрыт | G14, G16, T |
| Как переписать отбор и преобразование через включение вместо цепочки filter и map? | Основы | [py-lesson-020](../content/courses/python/basics/py-lesson-020/lesson.md), [py-lesson-015](../content/courses/python/basics/py-lesson-015/lesson.md) | закрыт | R, G15 |
| Где записать документацию функции, чтобы её можно было получить через __doc__? | Основы | [py-lesson-016](../content/courses/python/basics/py-lesson-016/lesson.md) | нет. Не разобрана строка документации функции. CF-3775 | G22 |
| Как вставить число в строку и задать число знаков после точки? | Уверенное понимание | [py-lesson-022](../content/courses/python/basics/py-lesson-022/lesson.md) | закрыт | R |
| Почему изменяемое поле экземпляра стоит создавать внутри __init__, а не в теле класса? | Уверенное понимание | [py-lesson-026](../content/courses/python/basics/py-lesson-026/lesson.md) | закрыт | D3 |
| Зачем выносить код успешного пути в else после except? | Уверенное понимание | [py-lesson-036](../content/courses/python/basics/py-lesson-036/lesson.md) | закрыт | G27, D14 |
| Как проверить значение на проблемной строке и продолжить выполнение без добавления print? | Уверенное понимание | [py-lesson-039](../content/courses/python/basics/py-lesson-039/lesson.md) | закрыт | R |
| Как оставить функции доступными при импорте, но не запускать демонстрацию модуля? | Уверенное понимание | [py-lesson-041](../content/courses/python/basics/py-lesson-041/lesson.md) | закрыт | G28, G29 |
| Как PYTHONPATH влияет на выбор модуля с тем же именем и чем это отличается от выбора venv? | Уверенное понимание | [py-lesson-041](../content/courses/python/basics/py-lesson-041/lesson.md), [py-lesson-042](../content/courses/python/basics/py-lesson-042/lesson.md) | частично. Порядок поиска и окружения разобраны отдельно, PYTHONPATH отсутствует. CF-3776 | T |
| Как работать над двумя проектами, которым требуются разные версии одной библиотеки? | Уверенное понимание | [py-lesson-042](../content/courses/python/basics/py-lesson-042/lesson.md) | закрыт | T |
| Почему выражение в круглых скобках с for нельзя повторно обойти как кортеж? | Глубокое понимание | [py-lesson-032](../content/courses/python/basics/py-lesson-032/lesson.md), [py-lesson-031](../content/courses/python/basics/py-lesson-031/lesson.md) | закрыт | G33, D5, R |
| Как обработать большой файл, не собирая все строки в список? | Глубокое понимание | [py-lesson-032](../content/courses/python/basics/py-lesson-032/lesson.md) | закрыт | R |
| Как обернуть вызов функции, сохранив её имя для диагностики? | Глубокое понимание | [py-lesson-033](../content/courses/python/basics/py-lesson-033/lesson.md) | закрыт | D15 |
| Какие методы управляют входом в with и выходом при исключении? | Глубокое понимание | [py-lesson-034](../content/courses/python/basics/py-lesson-034/lesson.md) | закрыт | D13, D16 |
| Как выбрать место для временной подмены зависимости, чтобы вызов попал в тестовый объект? | Глубокое понимание | [py-lesson-054](../content/courses/python/basics/py-lesson-054/lesson.md) | закрыт | D12 |
| Что может делать цикл событий, пока корутина ждёт незавершённую операцию? | Глубокое понимание | [py-lesson-056](../content/courses/python/basics/py-lesson-056/lesson.md) | закрыт | W |
| Почему для вычислений и ожидания ввода выбирают разные способы параллельной работы в CPython с GIL? | Глубокое понимание | [py-lesson-059](../content/courses/python/basics/py-lesson-059/lesson.md) | закрыт | D6, W |
| Как обработать целый числовой массив без цикла Python по элементам? | Глубокое понимание | [py-lesson-066](../content/courses/python/basics/py-lesson-066/lesson.md), [da-lesson-006](../content/courses/python/data/da-lesson-006/lesson.md) | закрыт | D18 |
| Как в CPython связаны компиляция исходника, байткод и исполнение команд? | Экспертный уровень | [py-lesson-002](../content/courses/python/basics/py-lesson-002/lesson.md), [py-lesson-041](../content/courses/python/basics/py-lesson-041/lesson.md) | нет. Разобраны исходный файл и импорт, путь исполнения не показан. CF-3777 | G1 |
| Почему после удаления последнего внешнего имени цикл из двух объектов может потребовать отдельной сборки мусора? | Экспертный уровень | [py-lesson-057](../content/courses/python/basics/py-lesson-057/lesson.md) | нет. Сборщик упомянут для задач, циклы ссылок не объяснены. CF-3778 | D9 |
| Как различить создание экземпляра и создание самого класса метаклассом? | Экспертный уровень | [py-lesson-026](../content/courses/python/basics/py-lesson-026/lesson.md) | нет. Есть создание экземпляра, отсутствует механизм создания класса. CF-3779 | D17 |

## Python Web

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Как связать HTTP-метод и путь с обработчиком FastAPI? | Основы | [pw-lesson-001](../content/courses/python/web/pw-lesson-001/lesson.md) | закрыт | W |
| Как отличить обязательный идентификатор в пути от необязательного фильтра в запросе? | Основы | [pw-lesson-002](../content/courses/python/web/pw-lesson-002/lesson.md) | закрыт | W |
| На каком этапе проверяются тип и допустимый диапазон входного поля? | Основы | [pw-lesson-003](../content/courses/python/web/pw-lesson-003/lesson.md), [pw-lesson-005](../content/courses/python/web/pw-lesson-005/lesson.md) | закрыт | W |
| Как отличить ошибку отсутствующей записи от ошибки входных данных? | Основы | [pw-lesson-004](../content/courses/python/web/pw-lesson-004/lesson.md), [pw-lesson-003](../content/courses/python/web/pw-lesson-003/lesson.md) | закрыт | W |
| Как не включить служебное поле в ответ, даже если оно есть у объекта? | Основы | [pw-lesson-006](../content/courses/python/web/pw-lesson-006/lesson.md) | закрыт | W |
| Откуда клиент может узнать схему запроса без чтения исходного кода сервера? | Основы | [pw-lesson-008](../content/courses/python/web/pw-lesson-008/lesson.md) | закрыт | W |
| Как принять файл вместо JSON и читать его порциями через UploadFile? | Основы | [pw-lesson-003](../content/courses/python/web/pw-lesson-003/lesson.md) | нет. Модель JSON не покрывает загрузку файла. CF-3780 | W |
| Сколько раз вычисляется общая зависимость в двух ветвях одного запроса? | Уверенное понимание | [pw-lesson-009](../content/courses/python/web/pw-lesson-009/lesson.md) | закрыт | W |
| Где добавить обработку, которая должна охватывать сразу несколько маршрутов? | Уверенное понимание | [pw-lesson-012](../content/courses/python/web/pw-lesson-012/lesson.md) | закрыт | W |
| Как закрепить время жизни сессии БД за одним запросом? | Уверенное понимание | [pw-lesson-013](../content/courses/python/web/pw-lesson-013/lesson.md), [pw-lesson-009](../content/courses/python/web/pw-lesson-009/lesson.md) | закрыт | W |
| Как оставить старый контракт доступным после появления второй версии маршрута? | Уверенное понимание | [pw-lesson-010](../content/courses/python/web/pw-lesson-010/lesson.md) | нет. Разделение маршрутов по файлам не раскрывает совместимость версий. CF-3781 | W |
| Что произойдёт с соседними запросами, если вызвать блокирующую библиотеку внутри async def? | Глубокое понимание | [pw-lesson-019](../content/courses/python/web/pw-lesson-019/lesson.md) | закрыт | W |
| Как разделить инициализацию на весь срок службы приложения и работу после ответа? | Глубокое понимание | [pw-lesson-020](../content/courses/python/web/pw-lesson-020/lesson.md) | закрыт | W |
| Почему локальный счётчик перестаёт отражать общее число запросов при нескольких процессах? | Глубокое понимание | [pw-lesson-023](../content/courses/python/web/pw-lesson-023/lesson.md) | закрыт | W |
| Как выбрать между FastAPI, Flask и Django для небольшого API и сайта с администрированием? | Глубокое понимание | [pw-lesson-024](../content/courses/python/web/pw-lesson-024/lesson.md) | закрыт | W |

## Анализ данных

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Как различить Series и DataFrame при выборе одного столбца и где сохраняются метки строк? | Основы | [da-lesson-002](../content/courses/python/data/da-lesson-002/lesson.md) | закрыт | P4, P5 |
| Почему loc и iloc выбирают разные строки после изменения числовых меток? | Основы | [da-lesson-002](../content/courses/python/data/da-lesson-002/lesson.md) | закрыт | P8 |
| Как выровнять таблицу по заданному списку меток и сохранить места для отсутствующих строк? | Основы | [da-lesson-002](../content/courses/python/data/da-lesson-002/lesson.md) | частично. Показан выбор по метке, но не восстановление пропущенных меток. CF-3782 | P7 |
| Как выбрать строки по двум условиям без перебора в Python? | Основы | [da-lesson-003](../content/courses/python/data/da-lesson-003/lesson.md) | закрыт | P19 |
| Как вычислить стоимость заказа для каждой строки сразу? | Основы | [da-lesson-004](../content/courses/python/data/da-lesson-004/lesson.md) | закрыт | P21 |
| Когда повторяющиеся названия выгодно хранить как category? | Основы | [da-lesson-010](../content/courses/python/data/da-lesson-010/lesson.md) | закрыт | P11 |
| Как различить удаление строк с пропусками и заполнение отсутствующих значений? | Основы | [da-lesson-011](../content/courses/python/data/da-lesson-011/lesson.md) | закрыт | P22, D20 |
| Как получить несколько сводных показателей для каждой группы? | Уверенное понимание | [da-lesson-014](../content/courses/python/data/da-lesson-014/lesson.md) | закрыт | P20 |
| Как выбрать срез по одному уровню составного индекса после группировки по двум полям? | Уверенное понимание | [da-lesson-014](../content/courses/python/data/da-lesson-014/lesson.md) | частично. Есть группировка по двум полям, нет выбора по уровню MultiIndex. CF-3783 | P6 |
| Когда таблицы нужно продолжить по строкам, а когда связать по ключу или индексу? | Уверенное понимание | [da-lesson-016](../content/courses/python/data/da-lesson-016/lesson.md) | частично. Есть merge и краткое упоминание concat, нет сопоставления с join. CF-3784 | D19, P13 |
| Чем сумма за календарный период отличается от скользящего среднего по последним дням? | Уверенное понимание | [da-lesson-018](../content/courses/python/data/da-lesson-018/lesson.md) | закрыт | P24, P28 |
| Как читать только нужные столбцы CSV частями, если весь файл не помещается в память? | Уверенное понимание | [da-lesson-026](../content/courses/python/data/da-lesson-026/lesson.md) | закрыт | P12, F11 |
