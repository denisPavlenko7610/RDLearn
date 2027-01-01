# Вопросы собеседований по AI и ML · CF-3518

На 01.01.2027 из 61 вопроса материалы полностью закрывают 49, частично — 8. Для 4 вопросов объяснения не найдено.
Десять из двенадцати пробелов относятся к классическому машинному обучению и оценке моделей.
Например, в курсе уже объясняется, почему будущие записи нельзя использовать для прогноза прошлого.
Открытый вопрос — как повторить такую проверку на нескольких датах.

## Границы проверки

Состав курсов сверен с [каталогом](../content/levels.json). В основной траектории 80 уроков AI и 76 уроков LLM Engineering.
Дополнительно проверены материалы «Архивариуса» (30), подготовки к собеседованию (27) и работы с помощником в коде (15).
Учитывались черновики. Выборка тематическая, частоту на живых собеседованиях не измеряли.
Здесь нет общих вопросов по [Python](CF-3517-python-interviews.md), резюме и найму.

Как и в [карте C#](CF-3512-csharp-interviews.md), «закрыт» означает, что из указанных материалов можно вывести ответ.
«Частично» означает, что недостаёт конкретного различия или шага. «Нет» означает, что механизм не объяснён.
Ссылка для такого вопроса указывает ближайшую предпосылку. Уровень — этап, на котором предлагается задать вопрос.
Для сложного вопроса по вводному материалу он может быть выше уровня исходного урока.
Уроки с префиксом avi содержат разборы собеседований, av — проект, aic — работу с помощником в коде.

## Открытые подборки

Буквы в таблице обозначают источники тем. Числа после G соответствуют номерам вопросов в подборке.
Формулировки и разделение широких вопросов на ситуации составлены для курса.

- [D · DataCamp](https://www.datacamp.com/blog/top-machine-learning-interview-questions) — признаки, разбиение по времени, выбор модели и дрейф.
- [G · GeeksforGeeks](https://www.geeksforgeeks.org/machine-learning/machine-learning-interview-questions/) — ошибки, метрики классификации, регуляризация и проверка моделей.
- [L · Generative AI, подборка Adity-star](https://github.com/Adity-star/Generative-AI/blob/main/Interview%20Questions/100_LLM_INTERVIEW_QUESTIONS.md) — трансформеры, векторы, генерация и дообучение.
- [C · Coderhouse](https://www.coderhouse.com/ve/articles/ai-engineer-interview-questions-what-hiring-teams-ask-how-to-prepare) — контекст, поиск, инструменты, качество и стоимость.
- [F · 4Geeks](https://4geeks.com/en/blog/ai-engineer/ai-engineer-interview-questions) — диагностика агентов, индексы, длинный контекст и защита проекта.

## Машинное обучение и оценка моделей

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Как отличить порог, заданный разработчиком, от порога, подобранного по примерам? | Основы | [ai-lesson-001](../content/courses/ai-agents/basics/ai-lesson-001/lesson.md) | закрыт | G1 |
| Как изменится постановка задачи, если вместо известных меток нужно найти группы похожих объектов? | Основы | [ai-lesson-001](../content/courses/ai-agents/basics/ai-lesson-001/lesson.md) | нет. Есть обучение по примерам с ответом, группировка без меток не разобрана. CF-3785 | D |
| Как превратить описание объекта в признаки, пригодные для расчёта? | Основы | [ai-lesson-002](../content/courses/ai-agents/basics/ai-lesson-002/lesson.md) | закрыт | G15 |
| Почему нумерация несвязанных категорий может исказить результат и как помогает one-hot? | Основы | [ai-lesson-002](../content/courses/ai-agents/basics/ai-lesson-002/lesson.md) | закрыт | G20 |
| Как изменение единиц измерения одного признака повлияет на поиск ближайшего объекта? | Уверенное понимание | [ai-lesson-002](../content/courses/ai-agents/basics/ai-lesson-002/lesson.md) | частично. Заряд приведён к доле, влияние масштаба на расстояния не показано. CF-3786 | D |
| Как проверить, насколько прогноз зависит от одного признака, не переобучая модель? | Глубокое понимание | [ai-lesson-002](../content/courses/ai-agents/basics/ai-lesson-002/lesson.md) | нет. Обсуждается польза нового признака, метод измерения вклада отсутствует. CF-3787 | D |
| Как распределить подбор порога и окончательную оценку между тремя выборками? | Основы | [ai-lesson-003](../content/courses/ai-agents/basics/ai-lesson-003/lesson.md), [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md) | закрыт | G5 |
| Почему записи одного клиента по обе стороны разбиения завышают оценку? | Основы | [ai-lesson-003](../content/courses/ai-agents/basics/ai-lesson-003/lesson.md), [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md) | закрыт | D, G5 |
| Как проверить модель на нескольких непересекающихся контрольных частях и объединить оценки? | Глубокое понимание | [ai-lesson-003](../content/courses/ai-agents/basics/ai-lesson-003/lesson.md) | частично. Есть одно разбиение, нет смены контрольных частей. CF-3788 | G12 |
| Как проверить прогноз спроса на нескольких датах, не дав модели увидеть будущее? | Глубокое понимание | [ai-lesson-003](../content/courses/ai-agents/basics/ai-lesson-003/lesson.md) | частично. Разделение по дате есть, несколько последовательных окон не показаны. CF-3789 | D |
| Почему ошибки разных знаков не компенсируются в MAE и в каких единицах читать результат? | Основы | [ai-lesson-004](../content/courses/ai-agents/basics/ai-lesson-004/lesson.md) | закрыт | G9 |
| Как один крупный промах изменит сравнение моделей по MAE и MSE? | Уверенное понимание | [ai-lesson-004](../content/courses/ai-agents/basics/ai-lesson-004/lesson.md), [ai-lesson-008](../content/courses/ai-agents/basics/ai-lesson-008/lesson.md) | частично. Есть MAE и квадрат одной ошибки, нет сравнения двух средних. CF-3790 | G9 |
| Как разнести решения детектора по четырём ячейкам матрицы ошибок? | Основы | [ai-lesson-005](../content/courses/ai-agents/basics/ai-lesson-005/lesson.md) | закрыт | G6 |
| Когда почти идеальная доля верных ответов скрывает полностью бесполезный детектор? | Основы | [ai-lesson-005](../content/courses/ai-agents/basics/ai-lesson-005/lesson.md), [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md) | закрыт | G11 |
| Какая метрика сильнее пострадает от пропущенных случаев и почему F1 реагирует на перекос? | Основы | [ai-lesson-005](../content/courses/ai-agents/basics/ai-lesson-005/lesson.md), [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md) | закрыт | G7 |
| Как из меток ближайших соседей получить класс и как выбор числа соседей изменит ответ? | Уверенное понимание | [ai-lesson-005](../content/courses/ai-agents/basics/ai-lesson-005/lesson.md), [avi-lesson-010](../content/courses/interviews/ai-engineer/avi-lesson-010/lesson.md) | нет. Поиск соседей по документам не объясняет голосование классификатора. CF-3791 | D |
| Как распознать переобучение по двум кривым и когда остановить обучение? | Глубокое понимание | [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md), [le-lesson-073](../content/courses/ai-agents/engineering/le-lesson-073/lesson.md) | закрыт | G2 |
| Как отличить устойчивую ошибку слишком простой модели от чувствительности к составу выборки? | Глубокое понимание | [ai-lesson-008](../content/courses/ai-agents/basics/ai-lesson-008/lesson.md), [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md) | частично. Переобучение показано, устойчивость к смене обучающих данных не сопоставлена со смещением. CF-3792 | G27, D |
| Чем отличаются штрафы L1 и L2 по влиянию на малые веса? | Глубокое понимание | [ai-lesson-008](../content/courses/ai-agents/basics/ai-lesson-008/lesson.md), [avi-lesson-008](../content/courses/interviews/ai-engineer/avi-lesson-008/lesson.md) | частично. Упомянут штраф за сложность, его варианты не раскрыты. CF-3793 | G4 |

## Языковые модели, контекст и поиск

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Как запрос и ключи определяют вклад значений в результат внимания? | Основы | [ai-lesson-009](../content/courses/ai-agents/basics/ai-lesson-009/lesson.md), [avi-lesson-007](../content/courses/interviews/ai-engineer/avi-lesson-007/lesson.md) | закрыт | L |
| Как закодировать позицию двух одинаковых токенов и чем это отличается от причинной маски? | Глубокое понимание | [ai-lesson-010](../content/courses/ai-agents/basics/ai-lesson-010/lesson.md) | частично. Порядок и маска названы, механизма представления позиции нет. CF-3794 | L |
| Почему два перевода одной фразы могут занимать разное число токенов? | Основы | [ai-lesson-011](../content/courses/ai-agents/basics/ai-lesson-011/lesson.md), [avi-lesson-007](../content/courses/interviews/ai-engineer/avi-lesson-007/lesson.md) | закрыт | L |
| Чем выбор самого вероятного продолжения отличается от случайного выбора по распределению? | Основы | [ai-lesson-012](../content/courses/ai-agents/basics/ai-lesson-012/lesson.md), [ai-lesson-013](../content/courses/ai-agents/basics/ai-lesson-013/lesson.md) | закрыт | L |
| Почему нулевая температура не гарантирует одинаковый текст при повторе запроса? | Основы | [ai-lesson-013](../content/courses/ai-agents/basics/ai-lesson-013/lesson.md), [avi-lesson-007](../content/courses/interviews/ai-engineer/avi-lesson-007/lesson.md) | закрыт | L, F |
| Почему полезный фрагмент может потеряться даже внутри допустимого окна и как перестроить контекст? | Основы | [ai-lesson-014](../content/courses/ai-agents/basics/ai-lesson-014/lesson.md), [le-lesson-013](../content/courses/ai-agents/engineering/le-lesson-013/lesson.md) | закрыт | C, F |
| Как ограничить выдуманные факты, если источники не подтверждают ответ? | Основы | [ai-lesson-015](../content/courses/ai-agents/basics/ai-lesson-015/lesson.md), [ai-lesson-044](../content/courses/ai-agents/basics/ai-lesson-044/lesson.md) | закрыт | C |
| Как показать формат классификации на примерах без обновления весов? | Уверенное понимание | [ai-lesson-017](../content/courses/ai-agents/basics/ai-lesson-017/lesson.md), [le-lesson-012](../content/courses/ai-agents/engineering/le-lesson-012/lesson.md) | закрыт | L |
| Как сравнить два промпта на одних вопросах и увидеть ухудшения за средним баллом? | Уверенное понимание | [ai-lesson-020](../content/courses/ai-agents/basics/ai-lesson-020/lesson.md), [le-lesson-016](../content/courses/ai-agents/engineering/le-lesson-016/lesson.md) | закрыт | C |
| Почему оценки памяти по числу параметров и разрядности недостаточно для запуска модели? | Уверенное понимание | [ai-lesson-027](../content/courses/ai-agents/basics/ai-lesson-027/lesson.md), [avi-lesson-009](../content/courses/interviews/ai-engineer/avi-lesson-009/lesson.md) | закрыт | L |
| Кто проверяет имя инструмента и параметры перед выполнением вызова? | Уверенное понимание | [ai-lesson-035](../content/courses/ai-agents/basics/ai-lesson-035/lesson.md), [ai-lesson-047](../content/courses/ai-agents/basics/ai-lesson-047/lesson.md) | закрыт | C |
| Как сравнить смысл двух текстов, если длины их векторов сильно различаются? | Уверенное понимание | [ai-lesson-036](../content/courses/ai-agents/basics/ai-lesson-036/lesson.md), [le-lesson-019](../content/courses/ai-agents/engineering/le-lesson-019/lesson.md) | закрыт | L |
| Когда крупный фрагмент мешает поиску, а мелкий обрывает нужный контекст? | Уверенное понимание | [ai-lesson-038](../content/courses/ai-agents/basics/ai-lesson-038/lesson.md), [le-lesson-018](../content/courses/ai-agents/engineering/le-lesson-018/lesson.md) | закрыт | C, F |
| Чем приближённый поиск платит за скорость и как проверить, что потери допустимы? | Уверенное понимание | [ai-lesson-039](../content/courses/ai-agents/basics/ai-lesson-039/lesson.md), [avi-lesson-010](../content/courses/interviews/ai-engineer/avi-lesson-010/lesson.md) | закрыт | L, F |
| Как найти и точный артикул, и переформулированное описание одной детали? | Уверенное понимание | [ai-lesson-040](../content/courses/ai-agents/basics/ai-lesson-040/lesson.md), [le-lesson-022](../content/courses/ai-agents/engineering/le-lesson-022/lesson.md) | закрыт | L |
| Как пройти от запроса пользователя до ответа с проверяемой ссылкой на документ? | Уверенное понимание | [ai-lesson-041](../content/courses/ai-agents/basics/ai-lesson-041/lesson.md), [av-lesson-013](../content/courses/projects/ai-engineer/av-lesson-013/lesson.md) | закрыт | C |
| Чем отличается повторное ранжирование найденных кандидатов от первоначального поиска? | Уверенное понимание | [ai-lesson-043](../content/courses/ai-agents/basics/ai-lesson-043/lesson.md), [le-lesson-023](../content/courses/ai-agents/engineering/le-lesson-023/lesson.md) | закрыт | F |
| Как установить, ошибся поиск или модель неверно использовала найденное? | Уверенное понимание | [ai-lesson-045](../content/courses/ai-agents/basics/ai-lesson-045/lesson.md), [avi-lesson-011](../content/courses/interviews/ai-engineer/avi-lesson-011/lesson.md) | закрыт | C, F |

## Агенты и эксплуатация

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Когда достаточно заранее заданных шагов и зачем иногда поручают выбор следующего действия модели? | Глубокое понимание | [ai-lesson-046](../content/courses/ai-agents/basics/ai-lesson-046/lesson.md), [avi-lesson-013](../content/courses/interviews/ai-engineer/avi-lesson-013/lesson.md) | закрыт | C |
| Как остановить агента, который повторяет один и тот же вызов без продвижения? | Глубокое понимание | [ai-lesson-050](../content/courses/ai-agents/basics/ai-lesson-050/lesson.md), [avi-lesson-013](../content/courses/interviews/ai-engineer/avi-lesson-013/lesson.md) | закрыт | C |
| Какие данные нужны для продолжения работы после остановки агента? | Глубокое понимание | [ai-lesson-054](../content/courses/ai-agents/basics/ai-lesson-054/lesson.md), [le-lesson-034](../content/courses/ai-agents/engineering/le-lesson-034/lesson.md) | закрыт | F |
| Как повторить запрос после сбоя, не повторив его внешний эффект? | Глубокое понимание | [ai-lesson-055](../content/courses/ai-agents/basics/ai-lesson-055/lesson.md), [av-lesson-007](../content/courses/projects/ai-engineer/av-lesson-007/lesson.md) | закрыт | C |
| Что меняется для клиента, если инструменты вынесены на сервер MCP? | Глубокое понимание | [ai-lesson-056](../content/courses/ai-agents/basics/ai-lesson-056/lesson.md), [avi-lesson-014](../content/courses/interviews/ai-engineer/avi-lesson-014/lesson.md) | закрыт | F |
| Когда координация нескольких исполнителей дороже работы одного агента? | Глубокое понимание | [ai-lesson-064](../content/courses/ai-agents/basics/ai-lesson-064/lesson.md), [le-lesson-040](../content/courses/ai-agents/engineering/le-lesson-040/lesson.md) | закрыт | F |
| Почему инструкции из найденного документа не должны менять разрешения помощника? | Глубокое понимание | [ai-lesson-071](../content/courses/ai-agents/basics/ai-lesson-071/lesson.md), [av-lesson-022](../content/courses/projects/ai-engineer/av-lesson-022/lesson.md) | закрыт | C, F |
| Какие данные нужно исключить при подготовке контекста из репозитория? | Глубокое понимание | [ai-lesson-072](../content/courses/ai-agents/basics/ai-lesson-072/lesson.md), [aic-lesson-003](../content/courses/foundations/ai-coding/aic-lesson-003/lesson.md) | закрыт | C |
| Как отдельно оценить цену входа, цену генерации и время до первого токена? | Глубокое понимание | [ai-lesson-074](../content/courses/ai-agents/basics/ai-lesson-074/lesson.md), [avi-lesson-018](../content/courses/interviews/ai-engineer/avi-lesson-018/lesson.md) | закрыт | C |
| Как по трассе установить, где потрачено время между запросом пользователя и вызовом API? | Глубокое понимание | [ai-lesson-075](../content/courses/ai-agents/basics/ai-lesson-075/lesson.md), [le-lesson-052](../content/courses/ai-agents/engineering/le-lesson-052/lesson.md) | закрыт | F |

## Инженерные решения и разбор проекта

| Вопрос | Уровень | Уроки | Итог | Сверка |
|---|---|---|---|---|
| Чем повторное использование начала промпта отличается от выдачи сохранённого ответа? | Экспертный уровень | [le-lesson-009](../content/courses/ai-agents/engineering/le-lesson-009/lesson.md) | закрыт | C |
| Как сравнить HNSW и IVF по устройству, памяти и полноте на одном корпусе? | Экспертный уровень | [le-lesson-020](../content/courses/ai-agents/engineering/le-lesson-020/lesson.md), [avi-lesson-010](../content/courses/interviews/ai-engineer/avi-lesson-010/lesson.md) | частично. Разобран граф HNSW, разбиение на ячейки IVF отсутствует. CF-3795 | F |
| Как не допустить попадания чужих документов в контекст при векторном поиске? | Экспертный уровень | [le-lesson-026](../content/courses/ai-agents/engineering/le-lesson-026/lesson.md), [av-lesson-021](../content/courses/projects/ai-engineer/av-lesson-021/lesson.md) | закрыт | L |
| Как обновить поисковый индекс после правки или удаления документа? | Экспертный уровень | [le-lesson-027](../content/courses/ai-agents/engineering/le-lesson-027/lesson.md), [av-lesson-009](../content/courses/projects/ai-engineer/av-lesson-009/lesson.md) | закрыт | L |
| Когда полнота одинакова, а первый полезный результат оказывается заметно ниже? | Экспертный уровень | [le-lesson-028](../content/courses/ai-agents/engineering/le-lesson-028/lesson.md), [av-lesson-011](../content/courses/projects/ai-engineer/av-lesson-011/lesson.md) | закрыт | F |
| Как выяснить, совпадают ли оценки модели-судьи с решениями людей? | Экспертный уровень | [le-lesson-048](../content/courses/ai-agents/engineering/le-lesson-048/lesson.md), [av-lesson-024](../content/courses/projects/ai-engineer/av-lesson-024/lesson.md) | закрыт | C |
| Как отличить небольшое улучшение ответов от случайного разброса на тестовых вопросах? | Экспертный уровень | [le-lesson-050](../content/courses/ai-agents/engineering/le-lesson-050/lesson.md), [avi-lesson-016](../content/courses/interviews/ai-engineer/avi-lesson-016/lesson.md) | закрыт | C |
| Можно ли перейти на более дешёвую модель, если на части важных запросов качество упало? | Экспертный уровень | [le-lesson-051](../content/courses/ai-agents/engineering/le-lesson-051/lesson.md), [avi-lesson-019](../content/courses/interviews/ai-engineer/avi-lesson-019/lesson.md) | закрыт | C |
| Как отличить сдвиг входных данных от ухудшения качества модели после выпуска? | Экспертный уровень | [le-lesson-052](../content/courses/ai-agents/engineering/le-lesson-052/lesson.md), [le-lesson-046](../content/courses/ai-agents/engineering/le-lesson-046/lesson.md) | нет. Есть трассы и оценка примеров, наблюдение за сдвигом распределений не разобрано. CF-3796 | D |
| Почему время чтения запроса и скорость последующей генерации измеряют отдельно? | Экспертный уровень | [le-lesson-069](../content/courses/ai-agents/engineering/le-lesson-069/lesson.md), [avi-lesson-007](../content/courses/interviews/ai-engineer/avi-lesson-007/lesson.md) | закрыт | L, F |
| Что менять при устаревших фактах, а что при устойчивой ошибке формата ответа? | Экспертный уровень | [le-lesson-070](../content/courses/ai-agents/engineering/le-lesson-070/lesson.md), [avi-lesson-009](../content/courses/interviews/ai-engineer/avi-lesson-009/lesson.md) | закрыт | C, L |
| Как разделить примеры для дообучения и проверить, не утратила ли модель прежние навыки? | Экспертный уровень | [le-lesson-071](../content/courses/ai-agents/engineering/le-lesson-071/lesson.md), [le-lesson-073](../content/courses/ai-agents/engineering/le-lesson-073/lesson.md) | закрыт | L |
| Как две узкие матрицы LoRA уменьшают число обучаемых параметров? | Экспертный уровень | [le-lesson-072](../content/courses/ai-agents/engineering/le-lesson-072/lesson.md), [avi-lesson-009](../content/courses/interviews/ai-engineer/avi-lesson-009/lesson.md) | закрыт | L |
| Как подкрепить рассказ о своём проекте измеримым результатом и объяснить отвергнутую альтернативу? | Глубокое понимание | [avi-lesson-024](../content/courses/interviews/ai-engineer/avi-lesson-024/lesson.md), [av-lesson-030](../content/courses/projects/ai-engineer/av-lesson-030/lesson.md) | закрыт | F |
