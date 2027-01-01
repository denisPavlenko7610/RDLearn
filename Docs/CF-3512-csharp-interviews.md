# C# на собеседовании · CF-3512

Срез на 01.01.2027. В четырёх каталогах 151 урок. Для 51 вопроса нашлось 39 полных ответов, 9 частичных и 3 пробела без объяснения.
Это тематическая выборка по языку и стандартной библиотеке. Частоту вопросов на живых интервью не измеряли.
Вопросы про поддержку версий продукта, конкретные веб-фреймворки и администрирование серверов в выборку не входят.

## Как читать карту

Уровень задаёт заголовок таблицы. Первый урок в строке — основное место разбора или предлагаемая точка для дополнения.
Вторая ссылка показывает, где искать остальную часть ответа. Технические префиксы уроков сохранены.
«Закрыт» означает, что ответ можно вывести из объяснения или разобранного примера. «Частично» означает, что недостаёт
одного из различий, нужных для ответа. «Нет» означает, что в курсе не найден разбор механизма.
Упоминание в коде, пример на другом языке и самостоятельная статья не засчитываются за объяснение.
Оценка относится к материалам в репозитории, включая черновики. Она не подтверждает публикацию или освоение темы.

## С чем сверяли

- [G · GeeksforGeeks](https://www.geeksforgeeks.org/c-sharp/c-sharp-interview-questions/) — базовые конструкции, типы, объекты и среда выполнения.
- [T · Toptal](https://www.toptal.com/developers/c-sharp/interview-questions) — задачи на прогноз поведения кода с пустыми значениями, структурами, замыканиями и ожиданием.
- [D · DotNet Brief](https://dotnetbrief.com/practice/csharp-dotnet-interview-questions/) — сценарии выбора API, LINQ, параллельность и управление памятью.

Число после буквы — номер вопроса в подборке на момент сверки. Для T ориентиром служит тема задачи.
Повторы объединены. Широкие темы разбиты на проверяемые ситуации. Для следующих карт стоит сохранять связь
между темой источника, своим вопросом, конкретным местом в курсе и критерием закрытия пробела.

## Основы

| Вопрос | Уроки | Итог | Сверка |
|---|---|---|---|
| Как компилятор определит тип переменной с var по правой части? | [cs-lesson-002](../content/courses/csharp/basic/cs-lesson-002/lesson.md) | закрыт | G7 |
| Почему сборка длинного отчёта через += создаёт лишние строки и когда пригодится StringBuilder? | [cs-lesson-007](../content/courses/csharp/basic/cs-lesson-007/lesson.md) | закрыт | G16, D5, D38 |
| Как выбрать между массивом на десять мест и списком для потока заявок неизвестной длины? | [cs-lesson-010](../content/courses/csharp/basic/cs-lesson-010/lesson.md), [cs-lesson-012](../content/courses/csharp/basic/cs-lesson-012/lesson.md) | закрыт | G15 |
| Как два метода с одним именем различаются по параметрам? | [cs-lesson-011](../content/courses/csharp/basic/cs-lesson-011/lesson.md) | закрыт | G11 |
| Зачем рекурсивному методу случай, на котором он больше не вызывает себя? | [cs-lesson-011](../content/courses/csharp/basic/cs-lesson-011/lesson.md) | закрыт | G12 |
| Почему у двух объектов одного класса могут быть разные значения полей? | [cs-lesson-014](../content/courses/csharp/basic/cs-lesson-014/lesson.md) | закрыт | G17 |
| Как разрешить запись свойства только при создании и обязать вызывающий код задать его? | [cs-lesson-015](../content/courses/csharp/basic/cs-lesson-015/lesson.md) | закрыт | D40, G20 |
| Как передать работу из одного конструктора другому без повторения инициализации? | [cs-lesson-016](../content/courses/csharp/basic/cs-lesson-016/lesson.md) | закрыт | G18, G19 |
| Как различить поле и одноимённый параметр конструктора? | [cs-lesson-016](../content/courses/csharp/basic/cs-lesson-016/lesson.md) | закрыт | G26 |
| Где у класса с первичным конструктором записываются параметры? | [cs-lesson-016](../content/courses/csharp/basic/cs-lesson-016/lesson.md) | закрыт | D41 |

## Уверенное понимание

| Вопрос | Уроки | Итог | Сверка |
|---|---|---|---|
| Что выбрать для известного при сборке лимита и для значения, полученного в конструкторе? | [jun-lesson-002](../content/courses/csharp/junior/jun-lesson-002/lesson.md), [cs-lesson-016](../content/courses/csharp/basic/cs-lesson-016/lesson.md) | закрыт | D22, G9 |
| Почему опечатка в имени метода может пройти компиляцию с dynamic, но не с var? | [jun-lesson-003](../content/courses/csharp/junior/jun-lesson-003/lesson.md), [cs-lesson-002](../content/courses/csharp/basic/cs-lesson-002/lesson.md) | частично. Вывод типа var разобран, позднее связывание dynamic отсутствует. CF-3760 | G7 |
| Как обозначить отсутствие показания, если ноль уже имеет смысл? | [jun-lesson-005](../content/courses/csharp/junior/jun-lesson-005/lesson.md) | закрыт | T |
| Как пропустить один элемент, прервать обход или выйти из метода целиком? | [jun-lesson-009](../content/courses/csharp/junior/jun-lesson-009/lesson.md), [cs-lesson-011](../content/courses/csharp/basic/cs-lesson-011/lesson.md) | закрыт | G14 |
| Когда переменной нужно значение до передачи по ref и что обязан сделать метод с out? | [jun-lesson-011](../content/courses/csharp/junior/jun-lesson-011/lesson.md) | закрыт | G10, D20 |
| Почему общий счётчик экземпляров хранится в статическом поле? | [jun-lesson-014](../content/courses/csharp/junior/jun-lesson-014/lesson.md) | закрыт | D19 |
| Где выбирается перегрузка, а где поведение зависит от фактического типа объекта? | [jun-lesson-015](../content/courses/csharp/junior/jun-lesson-015/lesson.md), [cs-lesson-011](../content/courses/csharp/basic/cs-lesson-011/lesson.md) | закрыт | G25 |
| Что выведет вызов через базовый тип после замены override на new? | [jun-lesson-015](../content/courses/csharp/junior/jun-lesson-015/lesson.md) | частично. Есть виртуальный вызов, нет сокрытия члена. CF-3761 | D39 |
| Когда двум реализациям нужен общий базовый класс, а когда достаточно интерфейса? | [jun-lesson-016](../content/courses/csharp/junior/jun-lesson-016/lesson.md), [cs-lesson-017](../content/courses/csharp/basic/cs-lesson-017/lesson.md) | закрыт | G23, G24, D17 |
| Что будет видно наследнику в другой сборке при protected, internal и protected internal? | [jun-lesson-016](../content/courses/csharp/junior/jun-lesson-016/lesson.md), [adv-lesson-005](../content/courses/csharp/advanced/adv-lesson-005/lesson.md) | частично. Модификаторы показаны раздельно. Граница сборки для наследника не разобрана. CF-3762 | G21, D18 |

## Глубокое понимание

| Вопрос | Уроки | Итог | Сверка |
|---|---|---|---|
| Что изменится в оригинале после присваивания и правки копии структуры или экземпляра класса? | [int-lesson-001](../content/courses/csharp/intermediate/int-lesson-001/lesson.md), [int-lesson-002](../content/courses/csharp/intermediate/int-lesson-002/lesson.md) | закрыт | G6, D9, T |
| Почему две отдельно созданные записи с одинаковыми данными могут быть равны? | [int-lesson-003](../content/courses/csharp/intermediate/int-lesson-003/lesson.md), [int-lesson-010](../content/courses/csharp/intermediate/int-lesson-010/lesson.md) | закрыт | D3 |
| Когда передача числа как object создаёт объект и как вернуть исходный тип? | [int-lesson-004](../content/courses/csharp/intermediate/int-lesson-004/lesson.md), [adv-lesson-009](../content/courses/csharp/advanced/adv-lesson-009/lesson.md) | закрыт | G8, D16 |
| Где компилятор предупредит о возможном null и какую проверку оставлять на входе? | [int-lesson-007](../content/courses/csharp/intermediate/int-lesson-007/lesson.md) | закрыт | D8 |
| Как выразить пересекающиеся условия через switch с when и обработать остаток? | [int-lesson-009](../content/courses/csharp/intermediate/int-lesson-009/lesson.md) | закрыт | D29 |
| Как дать обобщённому методу право вызывать член интерфейса у T? | [int-lesson-013](../content/courses/csharp/intermediate/int-lesson-013/lesson.md) | закрыт | D24 |
| Почему поиск по ключу обычно дешевле прохода по списку и при чём здесь коллизии? | [int-lesson-019](../content/courses/csharp/intermediate/int-lesson-019/lesson.md) | закрыт | D37 |
| Как соотносятся Predicate&lt;T&gt; и Func&lt;T, bool&gt; при передаче проверки в метод? | [int-lesson-021](../content/courses/csharp/intermediate/int-lesson-021/lesson.md) | частично. Есть Func и Action, но нет Predicate. CF-3763 | D32 |
| Почему функции, добавленные в цикле for, могут вернуть одно последнее значение? | [int-lesson-023](../content/courses/csharp/intermediate/int-lesson-023/lesson.md) | закрыт | T |
| Что может сделать подписчик с открытым полем делегата, но не с событием? | [int-lesson-024](../content/courses/csharp/intermediate/int-lesson-024/lesson.md) | закрыт | D31 |
| Как компилятор находит метод расширения и что изменит одноимённый метод экземпляра? | [int-lesson-026](../content/courses/csharp/intermediate/int-lesson-026/lesson.md) | нет. В цепочке LINQ виден вызов, механизм поиска есть только в статье JL-038. CF-3764 | D25 |
| Что увидит второй обход запроса после изменения входного списка? | [int-lesson-030](../content/courses/csharp/intermediate/int-lesson-030/lesson.md), [adv-lesson-019](../content/courses/csharp/advanced/adv-lesson-019/lesson.md) | закрыт | D26 |
| Когда выполнится код после очередного yield return? | [int-lesson-030](../content/courses/csharp/intermediate/int-lesson-030/lesson.md), [adv-lesson-017](../content/courses/csharp/advanced/adv-lesson-017/lesson.md) | закрыт | D33 |
| Как передать исключение выше, сохранив место исходного сбоя? | [int-lesson-031](../content/courses/csharp/intermediate/int-lesson-031/lesson.md) | закрыт | D23 |
| Кто вызовет Dispose при досрочном выходе из using? | [int-lesson-033](../content/courses/csharp/intermediate/int-lesson-033/lesson.md), [int-lesson-034](../content/courses/csharp/intermediate/int-lesson-034/lesson.md) | закрыт | D6 |
| Означает ли получение Task, что для работы выделили отдельный поток? | [int-lesson-036](../content/courses/csharp/intermediate/int-lesson-036/lesson.md), [int-lesson-037](../content/courses/csharp/intermediate/int-lesson-037/lesson.md) | частично. Есть незавершённая задача и очередь продолжений, нет прямого сравнения с потоком. CF-3765 | D36, T |
| Почему вызывающий код не может дождаться async void и получить ошибку через Task? | [int-lesson-036](../content/courses/csharp/intermediate/int-lesson-036/lesson.md), [int-lesson-040](../content/courses/csharp/intermediate/int-lesson-040/lesson.md) | частично. Правило про обработчик есть, фраза о неперехватываемой ошибке слишком общая. CF-3766 | D27 |
| Как разделить обязанности класса и перестать зависеть от конкретного хранилища? | [int-lesson-046](../content/courses/csharp/intermediate/int-lesson-046/lesson.md), [int-lesson-047](../content/courses/csharp/intermediate/int-lesson-047/lesson.md) | закрыт | D30 |
| Как распознать нарушение подстановки, когда наследник отказывается выполнять обещанную операцию? | [int-lesson-048](../content/courses/csharp/intermediate/int-lesson-048/lesson.md) | нет. Композиция разобрана, проверка договора при подстановке отсутствует. CF-3767 | D30 |

## Экспертный уровень

| Вопрос | Уроки | Итог | Сверка |
|---|---|---|---|
| Почему равные ключи обязаны иметь одинаковый хеш, но не наоборот? | [adv-lesson-001](../content/courses/csharp/advanced/adv-lesson-001/lesson.md) | закрыт | D21 |
| Почему вызов метода структуры через параметр in может работать с копией? | [adv-lesson-003](../content/courses/csharp/advanced/adv-lesson-003/lesson.md), [adv-lesson-004](../content/courses/csharp/advanced/adv-lesson-004/lesson.md) | закрыт | D20 |
| Почему сборщик проверяет молодые и старые объекты с разной частотой? | [adv-lesson-008](../content/courses/csharp/advanced/adv-lesson-008/lesson.md) | закрыт | D15 |
| Как обработать часть массива без выделения второго массива? | [adv-lesson-010](../content/courses/csharp/advanced/adv-lesson-010/lesson.md) | закрыт | D11 |
| Где выполняется фильтр у IQueryable и как меняется выполнение после перехода к LINQ по объектам? | [adv-lesson-024](../content/courses/csharp/advanced/adv-lesson-024/lesson.md) | закрыт | D2 |
| Как после WhenAll получить все ошибки и сохранить порядок успешных результатов? | [adv-lesson-025](../content/courses/csharp/advanced/adv-lesson-025/lesson.md), [adv-lesson-027](../content/courses/csharp/advanced/adv-lesson-027/lesson.md) | закрыт | D7 |
| При каком условии блокирующее ожидание Result мешает продолжению завершиться? | [adv-lesson-025](../content/courses/csharp/advanced/adv-lesson-025/lesson.md), [int-lesson-036](../content/courses/csharp/intermediate/int-lesson-036/lesson.md) | частично. Есть предупреждение о зависании, нет цепочки ожиданий. CF-3768 | D1, T |
| Как связать внешний сигнал отмены с собственной отменой операции? | [adv-lesson-026](../content/courses/csharp/advanced/adv-lesson-026/lesson.md), [int-lesson-039](../content/courses/csharp/intermediate/int-lesson-039/lesson.md) | закрыт | D10 |
| Чем защита пары связанных полей отличается от атомарного увеличения счётчика? | [adv-lesson-031](../content/courses/csharp/advanced/adv-lesson-031/lesson.md), [adv-lesson-032](../content/courses/csharp/advanced/adv-lesson-032/lesson.md), [adv-lesson-033](../content/courses/csharp/advanced/adv-lesson-033/lesson.md) | закрыт | D28 |
| Когда имеет смысл вернуть ValueTask вместо Task и какие ограничения получает вызывающий код? | [adv-lesson-038](../content/courses/csharp/advanced/adv-lesson-038/lesson.md) | частично. Есть пример DisposeAsync, но нет критерия выбора возвращаемого типа. CF-3769 | D34 |
| Как связаны промежуточный код, CLR и JIT при первом вызове метода? | [adv-lesson-048](../content/courses/csharp/advanced/adv-lesson-048/lesson.md), [adv-lesson-054](../content/courses/csharp/advanced/adv-lesson-054/lesson.md) | частично. Описаны прогрев JIT и AOT, нет связи CLR с IL. CF-3770 | G3, G4, D14 |
| На что влияет ConfigureAwait(false) при ожидании незавершённой задачи? | [adv-lesson-025](../content/courses/csharp/advanced/adv-lesson-025/lesson.md) | нет. Захват контекста продолжения через ConfigureAwait не рассмотрен. CF-3771 | D35 |
