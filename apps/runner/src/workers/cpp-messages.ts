// The compiler and the program speak English. The learner gets the common phrases in Russian too.

type Phrase = [RegExp, string];

const compilerPhrases: Phrase[] = [
    [/^use of undeclared identifier '(.+?)'; did you mean '(.+?)'\?/, 'Имя $1 не объявлено. Может быть, $2?'],
    [/^use of undeclared identifier '(.+?)'/, 'Имя $1 не объявлено.'],
    [/^unknown type name '(.+?)'/, 'Тип $1 не найден.'],
    [/^expected ';' (?:after|at end of) (.+)/, 'Не хватает точки с запятой.'],
    [/^expected '(.+?)'/, 'Здесь ожидается $1'],
    [/^expected expression/, 'Здесь ожидается выражение.'],
    [/^expected unqualified-id/, 'Здесь ожидается имя: лишний знак или код вне функции.'],
    [/^extraneous closing brace/, 'Лишняя закрывающая скобка.'],
    [/^no member named '(.+?)' in '(.+?)'/, 'В типе $2 нет $1.'],
    [/^no member named '(.+?)' in namespace '(.+?)'/, 'В пространстве $2 нет имени $1.'],
    [/^'(.+?)' is a private member of '(.+?)'/, '$1 закрыт внутри $2 (private).'],
    [/^'(.+?)' is a protected member of '(.+?)'/, '$1 доступен только наследникам $2 (protected).'],
    [/^no matching function for call to '(.+?)'/, 'Нет версии $1 с такими аргументами.'],
    [/^no matching constructor for initialization of '(.+?)'/, 'У $1 нет конструктора с такими аргументами.'],
    [/^too few arguments to function call, expected (\d+), have (\d+)/, 'Мало аргументов: нужно $1, передано $2.'],
    [/^too many arguments to function call, expected (\d+), have (\d+)/, 'Много аргументов: нужно $1, передано $2.'],
    [
        /^cannot initialize a (?:variable|parameter|member subobject) of type '(.+?)' with an? .value of type '(.+?)'/,
        'Значение $2 не превращается в $1.',
    ],
    [/^cannot assign to variable '(.+?)' with const-qualified type/, '$1 объявлена как const, её нельзя менять.'],
    [/^cannot assign to (?:non-static data member|return value)/, 'Это значение нельзя менять: оно const.'],
    [/^assigning to '(.+?)' from incompatible type '(.+?)'/, 'Значение $2 нельзя положить в $1.'],
    [/^no viable overloaded '(.+?)'/, 'Для этого значения действия $1 нет. Частая причина: оно const.'],
    [/^no viable conversion from '(.+?)' to '(.+?)'/, 'Значение $1 не превращается в $2.'],
    [
        /^(?:non-virtual member function marked 'override'|'(.+?)' marked 'override' but does not override)/,
        'Заменять нечего: в базовом классе такой функции нет. Сверь имя, параметры и const.',
    ],
    [/^redefinition of '(.+?)'/, 'Имя $1 уже занято: оно объявлено выше.'],
    [/^invalid operands to binary expression \('(.+?)' and '(.+?)'\)/, 'Между $1 и $2 нет такого действия.'],
    [/^call to (?:implicitly-)?deleted (?:copy )?constructor of '(.+?)'/, '$1 нельзя копировать.'],
    [
        /^(?:object|overload resolution) .*copy assignment operator is implicitly deleted/,
        'Этот объект нельзя копировать.',
    ],
    [/^variable type '(.+?)' is an abstract class/, '$1 абстрактный: сначала определи все чисто виртуальные функции.'],
    [
        /^allocating an object of abstract class type '(.+?)'/,
        '$1 абстрактный: сначала определи все чисто виртуальные функции.',
    ],
    [/^static assertion failed.*passed with a star/, 'Строке в UE_LOG и Printf нужна звёздочка: *Name, а не Name.'],
    [/^static assertion failed.*written as TEXT/, 'Строку для движка пишут в TEXT("...").'],
    [/^static assertion failed.*created by World->SpawnActor/, 'Актёра создаёт World->SpawnActor, а не NewObject.'],
    [/^static assertion failed(?:: (.*))?/, 'Проверка static_assert не прошла.'],
    [/^non-void function does not return a value/, 'Функция обещает вернуть значение, но return нет.'],
    [
        /^constexpr variable '(.+?)' must be initialized by a constant expression/,
        'Значение $1 нельзя посчитать во время сборки.',
    ],
    [
        /^non-constant-expression cannot be narrowed from type '(.+?)' to '(.+?)'/,
        'Фигурные скобки не дают потерять данные: $1 не помещается в $2.',
    ],
    [/^type '(.+?)' cannot be narrowed to '(.+?)'/, 'Фигурные скобки не дают потерять данные: $1 не помещается в $2.'],
    [
        /^constant expression evaluates to (.+?) which cannot be narrowed to type '(.+?)'/,
        'Число $1 не помещается в $2.',
    ],
    [/^'(.+?)' file not found/, 'Файл $1 не найден.'],
    [
        /^member function '(.+?)' not viable: 'this' argument has type '(.+?)'/,
        '$1 не обещает оставить объект прежним, а объект const.',
    ],
    [/^constraints not satisfied for (.+)/, 'Тип не подходит под требования шаблона.'],
    [/^variable '(.+?)' is (?:used )?uninitialized/, '$1 используется раньше, чем получает значение.'],
    [/^unused (?:variable|parameter) '(.+?)'/, '$1 нигде не используется.'],
    [
        /^comparison of integers of different signs: '(.+?)' and '(.+?)'/,
        'Сравниваются число со знаком и число без знака: $1 и $2.',
    ],
    [/^'delete' applied to a pointer that was allocated with 'new\[\]'/, 'Массив из new[] освобождают через delete[].'],
    [
        /^'delete\[\]' applied to a pointer that was allocated with 'new'/,
        'Память из new освобождают через delete, без скобок.',
    ],
    [/^all paths through this function will call itself/, 'Функция всегда вызывает саму себя и не остановится.'],
    [/^expression result unused/, 'Результат посчитан и выброшен.'],
    [/^using the result of an assignment as a condition/, 'В условии стоит = вместо ==.'],
    [/^ignoring return value of function declared with 'nodiscard'/, 'Результат этой функции нельзя выбрасывать.'],
    [
        /^address of stack memory associated with local variable '(.+?)' returned/,
        'Функция отдаёт адрес $1, а $1 исчезнет вместе с функцией.',
    ],
    [
        /^reference to stack memory associated with local variable '(.+?)' returned/,
        'Функция отдаёт ссылку на $1, а $1 исчезнет вместе с функцией.',
    ],
    [
        /^field '(.+?)' will be initialized after field '(.+?)'/,
        'Поля создаются в порядке объявления: $2 раньше, чем $1.',
    ],
    [
        /^'(.+?)' overrides a member function but is not marked 'override'/,
        '$1 заменяет функцию базового класса, но слова override нет.',
    ],
    [
        /^non-virtual destructor|has virtual functions but non-virtual destructor/,
        'У класса есть виртуальные функции, а деструктор не виртуальный.',
    ],
    [
        /^implicit conversion from '(.+?)' to '(.+?)' changes value from (.+?) to (.+)/,
        'Число $3 не помещается в $2 и станет $4.',
    ],
    [/^enumeration value '(.+?)' not handled in switch/, 'switch не разбирает случай $1.'],
];

const programPhrases: Phrase[] = [
    [
        /^(.+?):(\d+):\d+: runtime error: signed integer overflow: (.+?) cannot be represented in type '(.+?)'/,
        'Строка $2: переполнение, результат $3 не помещается в $4.',
    ],
    [/^(.+?):(\d+):\d+: runtime error: division by zero/, 'Строка $2: деление на ноль.'],
    [
        /^(.+?):(\d+):\d+: runtime error: index (-?\d+) out of bounds for type '(.+?)'/,
        'Строка $2: индекс $3 за границей массива $4.',
    ],
    [
        /^(.+?):(\d+):\d+: runtime error: .*null pointer.*/,
        'Строка $2: указатель пустой (nullptr), по нему никто не живёт.',
    ],
    [
        /^(.+?):(\d+):\d+: runtime error: execution reached the end of a value-returning function.*/,
        'Строка $2: функция дошла до конца без return.',
    ],
    [/^(.+?):(\d+):\d+: runtime error: .*/, 'Строка $2: неопределённое поведение, программа остановлена.'],
    [/^rdlearn:leak (\d+) (\d+)/, 'Утечка памяти: не освобождено блоков: $1, байт: $2.'],
    [/^rdlearn:double-delete (\d+)/, 'Двойное освобождение: этот блок памяти (байт: $1) уже освобождён.'],
    [/^rdlearn:foreign-delete .*/, 'delete получил адрес, который не выдавал new.'],
    [/^rdlearn:delete-of-array .*/, 'Массив выделен через new[], а освобождён через delete. Нужен delete[].'],
    [/^rdlearn:array-delete-of-one .*/, 'Память выделена через new, а освобождена через delete[]. Нужен delete.'],
    [/^rdlearn:write-past-block (\d+)/, 'Программа писала за границей блока памяти (байт: $1).'],
    [/^rdlearn:write-after-delete (\d+)/, 'Программа писала в память (байт: $1) уже после delete.'],
    [
        /^rdlearn:race (\d+) (\d+) (\d+)/,
        'Гонка данных: поток $1 и поток $2 работают с одной и той же памятью (байт: $3), хотя бы один из них пишет, и порядок между ними ничем не задан.',
    ],
    [
        /^rdlearn:lock-order (\d+) (\d+).*/,
        'Опасный порядок: поток $1 и поток $2 захватывают одни и те же мьютексы в разном порядке. Однажды они будут ждать друг друга вечно.',
    ],
    [/^rdlearn:self-deadlock (\d+).*/, 'Поток $1 захватывает мьютекс, который уже держит сам, и ждал бы вечно.'],
    [/^rdlearn:foreign-unlock (\d+).*/, 'Поток $1 освобождает мьютекс, который не держит.'],
    [
        /^rdlearn:stack (\d+).*/,
        'Поток $1 исчерпал стек. Частая причина: функция вызывает саму себя и не останавливается.',
    ],
    [/^rdlearn:stuck/, 'Программа зависла: все потоки ждут, и разбудить их некому.'],
    [/^rdlearn:waits-thread (\d+) (\d+)/, 'Поток $1 ждёт, когда закончит поток $2.'],
    [/^rdlearn:waits-mutex (\d+) (\d+)/, 'Поток $1 ждёт мьютекс, который держит поток $2.'],
    [/^rdlearn:waits-signal (\d+)/, 'Поток $1 ждёт сигнала (notify или set_value), но подать его уже некому.'],
    [
        /^.*libc\+\+ Hardening assertion .*? failed: (?:vector|span|array|string|basic_string|string_view|deque)\S*\[\] index out of bounds/,
        'Индекс за границей контейнера.',
    ],
    [
        /^.*libc\+\+ Hardening assertion .*? failed: .*(?:front|back|pop_back)\(\) called on an empty .*/,
        'Контейнер пустой, а программа просит у него элемент.',
    ],
    [/^.*libc\+\+ Hardening assertion .*? failed: (.+)/, 'Библиотека заметила ошибку: $1'],
    [/^libc\+\+abi: terminating due to uncaught exception of type (.+?): (.*)/, 'Исключение $1 никто не поймал: $2'],
    [/^libc\+\+abi: terminating due to uncaught exception of type (.+)/, 'Исключение $1 никто не поймал.'],
    [
        /^libc\+\+abi: terminating$/,
        'Сработал std::terminate. Частая причина: объект std::thread удалили, а join() для него не вызвали.',
    ],
    [/^Assertion failed: (.+) \[File:(.+?)\] \[Line: (\d+)\]/, 'Строка $3: проверка check($1) не прошла.'],
    [
        /^Array index out of bounds: (-?\d+) into an array of size (\d+)/,
        'Индекс $1 за границей: в списке $2 элементов.',
    ],
    [/^Array has changed during ranged-for iteration!/, 'Список изменили прямо во время обхода.'],
    [
        /^Objects of the engine are created by .*/,
        'Объекты движка создают NewObject, SpawnActor или CreateDefaultSubobject, а не new.',
    ],
    [/^No object initializer found.*/, 'CreateDefaultSubobject работает только в конструкторе.'],
    [/^GetWorldTimerManager: .*/, 'В конструкторе у актёра ещё нет мира. Таймер ставят в BeginPlay.'],
    [
        /^Do not directly call Event functions in Interfaces\. Call (.+?) instead\./,
        'Событие интерфейса зовут через $1.',
    ],
    [/^Format has more % than values: (.*)/, 'В строке знаков % больше, чем значений: $1'],
    [/^Format expects another type for %(.): (.*)/, 'Знаку %$1 досталось значение другого типа: $2'],
    [/^Assertion failed: (.+?) \((.+?): .*?: (\d+)\)/, 'Строка $3: проверка assert($1) не прошла.'],
];

function translate(text: string, phrases: Phrase[]): string | undefined {
    for (const [pattern, translation] of phrases) {
        const match = pattern.exec(text);
        if (match) return translation.replace(/\$(\d)/g, (_, group: string) => match[Number(group)] ?? '');
    }
    return undefined;
}

export function translateCompilerMessage(message: string): string {
    const translation = translate(message, compilerPhrases);
    return translation ? `${translation}\n${message}` : message;
}

/** Puts the Russian phrase before the line that it explains; the runner's own codes disappear. */
export function translateProgramErrors(stderr: string): string {
    return stderr
        .split('\n')
        .map(line => {
            const translation = translate(line, programPhrases);
            if (!translation) return line;
            if (!line.startsWith('rdlearn:')) return `${translation}\n${shorten(line)}`;
            return translation.replace(/([Пп])оток 0(?!\d)/g, (_, first) =>
                first === 'П' ? 'Главный поток' : 'главный поток',
            );
        })
        .join('\n');
}

/** Paths of the library mean nothing to the learner. */
function shorten(line: string): string {
    return line.replace(/^\/usr\/include\/c\+\+\/v1\/\S*?([\w.]+:\d+: )/, '$1');
}
