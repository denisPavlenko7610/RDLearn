import {cells, range, Trace, type Algorithm, type Item, type Row, type Tone} from '../frames.ts';

const chain = (
    values: number[],
    arrows: ('next' | 'back' | 'none')[],
    tones: Partial<Record<number, Tone>>,
    marks: Record<string, number>,
    loop?: number,
): Row => ({
    kind: 'links',
    items: values.map((value, id): Item => ({id, text: String(value), tone: tones[id]})),
    arrows,
    marks,
    loop,
});

const reverseList: Algorithm = {
    title: 'Разворот связного списка',
    code: `
Node? previous = null; //@start
while (head != null) //@check
{
    Node? next = head.Next; //@next
    head.Next = previous; //@turn
    previous = head; //@move
    head = next;
}`,
    fields: [{name: 'data', label: 'Узлы', kind: 'numbers', min: 1, max: 99, count: [1, 6]}],
    run({data}) {
        const trace = new Trace();
        const n = data.length;
        const arrows: ('next' | 'back' | 'none')[] = Array<'next'>(Math.max(n - 1, 0)).fill('next');
        const text = (at: number) => (at < 0 || at >= n ? 'null' : data[at]);
        const row = (head: number, tones: Partial<Record<number, Tone>> = {}, extra: Record<string, number> = {}) => {
            const marks: Record<string, number> = {...extra};
            if (head > 0) marks.previous = head - 1;
            if (head < n) marks.head = head;
            return [chain(data, [...arrows], {...range(0, head - 1, 'done'), ...tones}, marks)];
        };
        trace.add('start', 'Готовой части пока нет, поэтому previous равен null.', row(0), {
            previous: 'null',
            head: text(0),
        });
        for (let head = 0; head < n; head++) {
            const values = {previous: text(head - 1), head: text(head), next: text(head + 1)};
            trace.add(
                'next',
                head + 1 < n
                    ? `Запоминаем ${data[head + 1]}: сейчас мы оборвём стрелку к нему.`
                    : 'Дальше узлов нет, next равен null.',
                row(head, {[head]: 'active'}, head + 1 < n ? {next: head + 1} : {}),
                values,
            );
            if (head < n - 1) arrows[head] = 'none';
            if (head > 0) arrows[head - 1] = 'back';
            trace.add(
                'turn',
                head === 0
                    ? `${data[0]} станет последним: его стрелка смотрит в null.`
                    : `Стрелка от ${data[head]} теперь ведёт назад, к ${data[head - 1]}.`,
                row(head, {[head]: 'change'}, head + 1 < n ? {next: head + 1} : {}),
                values,
            );
            trace.add(
                'move',
                head + 1 < n ? 'Оба указателя переходят на шаг вперёд.' : 'Указатель head вышел за список.',
                row(head + 1),
                {previous: text(head), head: text(head + 1)},
            );
        }
        trace.add('check', `head равен null. Новое начало списка: ${data[n - 1]}.`, row(n, range(0, n - 1, 'done')), {
            previous: text(n - 1),
            head: 'null',
        });
        return trace.frames;
    },
};

const findCycle: Algorithm = {
    title: 'Черепаха и заяц: поиск цикла',
    code: `
Node? slow = head, fast = head; //@start
while (fast?.Next != null) //@check
{
    slow = slow!.Next;
    fast = fast.Next.Next; //@move
    if (slow == fast) return true; //@meet
}
return false; //@end`,
    fields: [
        {name: 'size', label: 'Узлов', kind: 'number', min: 2, max: 8},
        {name: 'target', label: 'Куда ведёт последний (0: никуда)', kind: 'number', min: 0, max: 8},
    ],
    check: ({size, target}) => (target <= size ? undefined : 'Такого узла в списке нет.'),
    run({size, target}) {
        const values = Array.from({length: size}, (_, index) => index + 1);
        const loop = target === 0 ? undefined : target - 1;
        const next = (at: number) => (at < size - 1 ? at + 1 : loop);
        const trace = new Trace();
        const row = (slow: number, fast: number | undefined, tones: Partial<Record<number, Tone>> = {}) => [
            chain(
                values,
                Array<'next'>(size - 1).fill('next'),
                tones,
                fast === undefined ? {slow} : {slow, fast},
                loop,
            ),
        ];
        let slow = 0;
        let fast: number | undefined = 0;
        trace.add('start', 'Оба указателя в начале списка.', row(slow, fast));
        for (;;) {
            const step: number | undefined = fast === undefined ? undefined : next(fast);
            if (step === undefined) {
                trace.add('end', 'Быстрый указатель дошёл до конца: цикла нет.', row(slow, fast));
                return trace.frames;
            }
            slow = next(slow)!;
            fast = next(step);
            trace.add(
                'move',
                fast === undefined
                    ? 'Медленный прошёл шаг, быстрый вышел за конец списка.'
                    : `Медленный прошёл шаг и стоит на ${slow + 1}, быстрый прошёл два и стоит на ${fast + 1}.`,
                row(slow, fast, fast === undefined ? {[slow]: 'active'} : {[slow]: 'active', [fast]: 'change'}),
            );
            if (slow === fast) {
                trace.add(
                    'meet',
                    `Встретились на узле ${slow + 1}: в списке есть цикл.`,
                    row(slow, fast, {[slow]: 'done'}),
                );
                return trace.frames;
            }
        }
    },
};

const brackets: Algorithm = {
    title: 'Проверка скобок стеком',
    code: `
foreach (char c in text)
{
    if (c is '(' or '[') open.Push(c); //@push
    else if (c is ')' or ']')
    {
        char pair = c == ')' ? '(' : '[';
        if (!open.TryPop(out char top) || top != pair) return false; //@pop
    }
}
return open.Count == 0; //@end`,
    fields: [{name: 'text', label: 'Текст', kind: 'text', min: 1, max: 12, pattern: /^[\w[\]()]+$/}],
    run({text}) {
        const trace = new Trace();
        const chars = [...text];
        const open: {id: string; text: string}[] = [];
        const rows = (at: number, tone?: Tone) => [
            cells(
                'text',
                chars,
                {...range(0, at - 1, 'muted'), [at]: 'active'},
                at < chars.length ? {marks: {c: at}} : {},
            ),
            cells('open, стек', open, open.length > 0 && tone ? {[open.length - 1]: tone} : {}, {
                slots: Math.max(6, open.length),
                marks: open.length > 0 ? {верх: open.length - 1} : {},
            }),
        ];
        for (const [at, c] of chars.entries()) {
            if (c === '(' || c === '[') {
                open.push({id: `${at}`, text: c});
                trace.add('push', `Открылась ${c}. Кладём её на верх стека.`, rows(at, 'change'));
            } else if (c === ')' || c === ']') {
                const pair = c === ')' ? '(' : '[';
                const top = open.at(-1)?.text;
                if (top !== pair) {
                    trace.add(
                        'pop',
                        top
                            ? `Закрывается ${c}, а последней открылась ${top}. Скобки перепутаны, ответ false.`
                            : `Закрывается ${c}, а открытых скобок нет. Ответ false.`,
                        rows(at, 'active'),
                    );
                    return trace.frames;
                }
                trace.add('pop', `Закрывается ${c}, на верху её пара ${top}. Снимаем.`, rows(at, 'done'));
                open.pop();
            } else trace.add('push', `${c} не скобка, идём дальше.`, rows(at));
        }
        trace.add(
            'end',
            open.length === 0
                ? 'Текст закончился, стек пуст. Ответ true.'
                : `Текст закончился, а в стеке осталось: ${open.map(item => item.text).join(' ')}. Ответ false.`,
            rows(chars.length, open.length > 0 ? 'active' : undefined),
        );
        return trace.frames;
    },
};

const ringBuffer: Algorithm = {
    title: 'Очередь в массиве по кругу',
    code: `
void Enqueue(int value)
{
    buffer[(head + count) % buffer.Length] = value; //@put
    count++;
}

int Dequeue()
{
    int value = buffer[head]; //@take
    head = (head + 1) % buffer.Length; //@move
    count--;
    return value;
}`,
    fields: [{name: 'text', label: 'Команды: + встать, - выйти', kind: 'text', min: 1, max: 14, pattern: /^[+-]+$/}],
    run({text}) {
        const size = 4;
        const buffer: (number | undefined)[] = Array<undefined>(size).fill(undefined);
        const trace = new Trace();
        let head = 0;
        let count = 0;
        let guest = 0;
        const row = (tones: Partial<Record<number, Tone>> = {}) => [
            cells(
                'buffer',
                buffer.map(value => (value === undefined ? undefined : {id: value, text: String(value)})),
                tones,
                {slots: size, marks: {head, свободно: (head + count) % size}},
            ),
        ];
        trace.add('put', 'Очередь пуста. head показывает на того, кто выйдет первым.', row(), {head, count});
        for (const command of text) {
            if (command === '+') {
                if (count === size) {
                    trace.add(
                        'put',
                        'Места нет: count равен длине массива. Такого гостя не принять.',
                        row(range(0, size - 1, 'active')),
                        {head, count},
                    );
                    continue;
                }
                const place = (head + count) % size;
                buffer[place] = ++guest;
                count++;
                trace.add(
                    'put',
                    place < head
                        ? `Конец массива занят, ${guest} встаёт в начало, на место ${place}.`
                        : `${guest} встаёт на место ${place}.`,
                    row({[place]: 'change'}),
                    {head, count},
                );
            } else {
                if (count === 0) {
                    trace.add('take', 'Очередь пуста, выходить некому.', row(), {head, count});
                    continue;
                }
                trace.add('take', `Выходит ${buffer[head]}: он на месте head.`, row({[head]: 'active'}), {head, count});
                buffer[head] = undefined;
                head = (head + 1) % size;
                count--;
                trace.add(
                    'move',
                    head === 0
                        ? 'После последнего места head возвращается в начало.'
                        : 'Никто не сдвинулся, изменился только head.',
                    row(),
                    {head, count},
                );
            }
        }
        return trace.frames;
    },
};

const windowMax: Algorithm = {
    title: 'Максимум скользящего окна',
    code: `
for (int i = 0; i < data.Length; i++)
{
    if (window.Count > 0 && window.First!.Value <= i - k)
        window.RemoveFirst(); //@old
    while (window.Count > 0 && data[window.Last!.Value] <= data[i])
        window.RemoveLast(); //@weak
    window.AddLast(i); //@add
    if (i >= k - 1)
        Console.WriteLine(data[window.First!.Value]); //@max
}`,
    fields: [
        {name: 'data', label: 'data', kind: 'numbers', min: 1, max: 99, count: [2, 9]},
        {name: 'size', label: 'k', kind: 'number', min: 1, max: 5},
    ],
    check: ({data, size}) => (size <= data.length ? undefined : 'Окно не может быть длиннее данных.'),
    run({data, size: k}) {
        const trace = new Trace();
        const deque: number[] = [];
        const answers: number[] = [];
        const rows = (i: number, tone?: [number, Tone]) => [
            cells(
                'data',
                data,
                {...range(0, i - k, 'muted'), [i]: 'active'},
                {span: [Math.max(0, i - k + 1), i], marks: {i}},
            ),
            cells(
                'window, кандидаты',
                deque.map(index => ({id: index, text: String(data[index])})),
                tone ? {[tone[0]]: tone[1]} : {},
                {slots: Math.max(k, deque.length)},
            ),
            cells('максимумы', answers, range(0, answers.length - 1, 'done'), {slots: data.length - k + 1}),
        ];
        data.forEach((value, i) => {
            if (deque.length > 0 && deque[0] <= i - k) {
                const old = deque.shift()!;
                trace.add('old', `${data[old]} вышло из окна слева.`, rows(i), {i, k});
            }
            while (deque.length > 0 && data[deque.at(-1)!] <= value) {
                const weak = deque.at(-1)!;
                trace.add(
                    'weak',
                    `${data[weak]} не больше ${value} и уйдёт раньше: максимумом уже не станет.`,
                    rows(i, [deque.length - 1, 'active']),
                    {i, k},
                );
                deque.pop();
            }
            deque.push(i);
            trace.add('add', `${value} встаёт в конец кандидатов.`, rows(i, [deque.length - 1, 'change']), {i, k});
            if (i < k - 1) return;
            answers.push(data[deque[0]]);
            trace.add('max', `Окно полное. Максимум стоит первым: ${data[deque[0]]}.`, rows(i, [0, 'done']), {i, k});
        });
        return trace.frames;
    },
};

const pairSum: Algorithm = {
    title: 'Пара с нужной суммой за один проход',
    code: `
var seen = new Dictionary<int, int>(); //@start
for (int i = 0; i < weights.Length; i++)
{
    int need = target - weights[i];
    if (seen.TryGetValue(need, out int j)) //@ask
        return (j, i); //@found
    seen[weights[i]] = i; //@save
}`,
    fields: [
        {name: 'data', label: 'weights', kind: 'numbers', min: 1, max: 99, count: [2, 8]},
        {name: 'target', label: 'target', kind: 'number', min: 2, max: 198},
    ],
    run({data, target}) {
        const trace = new Trace();
        const seen = new Map<number, number>();
        const rows = (
            i: number,
            tones: Partial<Record<number, Tone>> = {},
            key?: number,
            tone: Tone = 'change',
        ): Row[] => [
            cells(
                'weights',
                data,
                {...(i >= 0 ? {[i]: 'active' as Tone} : {}), ...tones},
                i >= 0 && i < data.length ? {marks: {i}} : {},
            ),
            {
                kind: 'groups',
                title: 'seen: вес и его место',
                groups: [...seen].map(([weight, place]) => ({
                    label: String(weight),
                    tone: weight === key ? tone : undefined,
                    items: [{id: weight, text: String(place)}],
                })),
            },
        ];
        trace.add('start', `Ищем два веса с суммой ${target}. Словарь пока пуст.`, rows(-1));
        for (const [i, weight] of data.entries()) {
            const need = target - weight;
            const j = seen.get(need);
            if (j !== undefined) {
                trace.add('ask', `К ${weight} нужен ${need}. Он уже встречался!`, rows(i, {}, need, 'active'), {
                    i,
                    need,
                });
                trace.add(
                    'found',
                    `Пара найдена: места ${j} и ${i}, ${need} + ${weight} = ${target}.`,
                    rows(i, {[i]: 'done', [j]: 'done'}, need, 'done'),
                    {i, j},
                );
                return trace.frames;
            }
            trace.add('ask', `К ${weight} нужен ${need}. В словаре его нет.`, rows(i), {i, need});
            seen.set(weight, i);
            trace.add('save', `Запоминаем: вес ${weight} на месте ${i}.`, rows(i, {}, weight), {i, need});
        }
        trace.add('start', 'Все веса просмотрены, пары нет.', rows(-1, range(0, data.length - 1, 'muted')));
        return trace.frames;
    },
};

const wordCounts: Algorithm = {
    title: 'Подсчёт в словаре',
    code: `
var counts = new Dictionary<char, int>(); //@start
foreach (char letter in text)
    counts[letter] = counts.GetValueOrDefault(letter) + 1; //@count`,
    fields: [{name: 'text', label: 'Текст', kind: 'text', min: 1, max: 12, pattern: /^[\p{L}\d]+$/u}],
    run({text}) {
        const trace = new Trace();
        const counts = new Map<string, number>();
        const chars = [...text];
        const rows = (at: number): Row[] => [
            cells('text', chars, {...range(0, at - 1, 'muted'), [at]: 'active'}),
            {
                kind: 'groups',
                title: 'counts',
                groups: [...counts].map(([letter, count]) => ({
                    label: letter,
                    tone: chars[at] === letter ? 'change' : undefined,
                    items: Array.from({length: count}, (_, index) => ({id: index, text: '■'})),
                })),
            },
        ];
        trace.add('start', 'Словарь пуст. Каждую букву посмотрим один раз.', [
            cells('text', chars),
            {kind: 'groups', title: 'counts', groups: []},
        ]);
        chars.forEach((letter, at) => {
            const count = (counts.get(letter) ?? 0) + 1;
            counts.set(letter, count);
            trace.add(
                'count',
                count === 1 ? `«${letter}» впервые: 0 + 1 = 1.` : `«${letter}» уже была: ${count - 1} + 1 = ${count}.`,
                rows(at),
                {letter, count},
            );
        });
        trace.add('count', `Букв ${chars.length}, разных ${counts.size}. Хватило одного прохода.`, rows(chars.length));
        return trace.frames;
    },
};

const unique: Algorithm = {
    title: 'Удаление повторов множеством',
    code: `
var seen = new HashSet<int>();
var result = new List<int>();
foreach (int item in data)
    if (seen.Add(item)) //@ask
        result.Add(item); //@add`,
    fields: [{name: 'data', label: 'data', kind: 'numbers', min: 1, max: 99, count: [2, 9]}],
    run({data}) {
        const trace = new Trace();
        const result: number[] = [];
        const rows = (at: number, tone: Tone, found?: number) => [
            cells('data', data, {...range(0, at - 1, 'muted'), [at]: tone}),
            cells(
                'result',
                result.map(value => ({id: value, text: String(value)})),
                found === undefined ? {} : {[found]: tone},
                {slots: data.length},
            ),
        ];
        data.forEach((item, at) => {
            const place = result.indexOf(item);
            if (place >= 0) {
                trace.add('ask', `${item} уже есть в seen: Add вернул false, пропускаем.`, rows(at, 'active', place), {
                    item,
                    'seen.Count': result.length,
                });
                return;
            }
            result.push(item);
            trace.add(
                'add',
                `${item} впервые: Add вернул true, берём в ответ.`,
                rows(at, 'change', result.length - 1),
                {item, 'seen.Count': result.length},
            );
        });
        trace.add('add', 'Порядок первых встреч сохранён, повторов нет.', rows(data.length, 'done'), {
            'seen.Count': result.length,
        });
        return trace.frames;
    },
};

const hashBuckets: Algorithm = {
    title: 'Ключи по корзинам',
    code: `
foreach (int key in keys)
{
    int b = key % buckets.Length; //@hash
    buckets[b] = new Node(key, buckets[b]); //@put
}`,
    fields: [
        {name: 'data', label: 'keys', kind: 'numbers', min: 1, max: 999, count: [1, 9]},
        {name: 'size', label: 'Корзин', kind: 'number', min: 2, max: 8},
    ],
    run({data, size}) {
        const trace = new Trace();
        const buckets: number[][] = Array.from({length: size}, () => []);
        const rows = (at: number, bucket?: number, added?: boolean): Row[] => [
            cells('keys', data, {...range(0, at - 1, 'muted'), [at]: 'active'}),
            {
                kind: 'groups',
                title: 'buckets',
                groups: buckets.map((keys, index) => ({
                    label: String(index),
                    tone: index === bucket ? 'active' : undefined,
                    items: keys.map((key, place) => ({
                        id: `${key}-${keys.length - place}`,
                        text: String(key),
                        tone: added && index === bucket && place === 0 ? 'change' : undefined,
                    })),
                })),
            },
        ];
        data.forEach((key, at) => {
            const b = key % size;
            trace.add('hash', `${key} % ${size} = ${b}: место ключа известно без поиска.`, rows(at, b), {key, b});
            const collision = buckets[b].length > 0;
            buckets[b].unshift(key);
            trace.add(
                'put',
                collision
                    ? `В корзине ${b} уже кто-то есть. Это коллизия: ключ встаёт в начало цепочки.`
                    : `Корзина ${b} была пуста, кладём ключ.`,
                rows(at, b, true),
                {key, b},
            );
        });
        const longest = Math.max(...buckets.map(keys => keys.length));
        trace.add(
            'put',
            `Самая длинная цепочка: ${longest}. Столько сравнений понадобится в худшем случае.`,
            rows(data.length),
        );
        return trace.frames;
    },
};

export const collections: Record<string, Algorithm> = {
    'reverse-list': reverseList,
    'find-cycle': findCycle,
    brackets,
    'ring-buffer': ringBuffer,
    'window-max': windowMax,
    'pair-sum': pairSum,
    'letter-counts': wordCounts,
    unique,
    'hash-buckets': hashBuckets,
};
