import {
    cells,
    range,
    toItems,
    toNums,
    Trace,
    type Algorithm,
    type Field,
    type Num,
    type Row,
    type Tone,
} from '../frames.ts';

const numbers: Field = {name: 'data', label: 'Числа', kind: 'numbers', min: 1, max: 99, count: [2, 9]};

function swap(data: Num[], a: number, b: number): void {
    [data[a], data[b]] = [data[b], data[a]];
}

const bars = (data: Num[], tones: Partial<Record<number, Tone>>, marks: Record<string, number> = {}): Row =>
    cells(undefined, toItems(data), tones, {bars: true, marks});

const bubbleSort: Algorithm = {
    title: 'Сортировка пузырьком',
    code: `
for (int pass = 0; pass < data.Length - 1; pass++) //@pass
{
    bool swapped = false;
    for (int i = 0; i + 1 < data.Length - pass; i++)
        if (data[i] > data[i + 1]) //@compare
        {
            (data[i], data[i + 1]) = (data[i + 1], data[i]); //@swap
            swapped = true;
        }
    if (!swapped) break; //@stop
}`,
    fields: [numbers],
    run({data: input}) {
        const data = toNums(input);
        const n = data.length;
        const trace = new Trace();
        for (let pass = 0; pass < n - 1; pass++) {
            const done = range(n - pass, n - 1, 'done');
            trace.add('pass', `Проход ${pass + 1}. Сравниваем соседей слева направо.`, [bars(data, done)], {pass});
            let swapped = false;
            for (let i = 0; i + 1 < n - pass; i++) {
                const [left, right] = [data[i].value, data[i + 1].value];
                const pair = {...done, [i]: 'active', [i + 1]: 'active'} as const;
                const marks = {i, 'i + 1': i + 1};
                trace.add(
                    'compare',
                    left > right
                        ? `${left} больше ${right}: стоят неверно.`
                        : `${left} не больше ${right}: порядок верный.`,
                    [bars(data, pair, marks)],
                    {pass, i},
                );
                if (left <= right) continue;
                swap(data, i, i + 1);
                swapped = true;
                trace.add(
                    'swap',
                    `Меняем ${left} и ${right} местами.`,
                    [bars(data, {...done, [i]: 'change', [i + 1]: 'change'}, marks)],
                    {pass, i},
                );
            }
            if (!swapped) {
                trace.add(
                    'stop',
                    'За проход ни одного обмена, значит, порядок уже верный.',
                    [bars(data, range(0, n - 1, 'done'))],
                    {pass},
                );
                return trace.frames;
            }
            trace.add(
                'stop',
                `${data[n - 1 - pass].value} на своём месте. Следующий проход короче.`,
                [bars(data, range(n - 1 - pass, n - 1, 'done'))],
                {pass},
            );
        }
        trace.add('pass', 'Проходы закончились, массив упорядочен.', [bars(data, range(0, n - 1, 'done'))]);
        return trace.frames;
    },
};

const selectionSort: Algorithm = {
    title: 'Сортировка выбором',
    code: `
for (int i = 0; i < data.Length - 1; i++) //@start
{
    int min = i;
    for (int j = i + 1; j < data.Length; j++)
        if (data[j] < data[min]) //@compare
            min = j; //@min
    (data[i], data[min]) = (data[min], data[i]); //@swap
}`,
    fields: [numbers],
    run({data: input}) {
        const data = toNums(input);
        const n = data.length;
        const trace = new Trace();
        for (let i = 0; i < n - 1; i++) {
            const done = range(0, i - 1, 'done');
            let min = i;
            trace.add(
                'start',
                `Ищем наименьший для места ${i}. Пока это ${data[i].value}.`,
                [bars(data, {...done, [i]: 'active'}, {i, min})],
                {i, min},
            );
            for (let j = i + 1; j < n; j++) {
                const smaller = data[j].value < data[min].value;
                trace.add(
                    'compare',
                    `${data[j].value} ${smaller ? 'меньше' : 'не меньше'} ${data[min].value}.`,
                    [bars(data, {...done, [min]: 'active', [j]: 'active'}, {i, min, j})],
                    {i, min, j},
                );
                if (!smaller) continue;
                min = j;
                trace.add(
                    'min',
                    `Запоминаем место ${j}: там наименьший из просмотренных.`,
                    [bars(data, {...done, [min]: 'change'}, {i, min, j})],
                    {i, min, j},
                );
            }
            const value = data[min].value;
            swap(data, i, min);
            trace.add(
                'swap',
                min === i ? `${value} уже стоит на месте.` : `Ставим ${value} на место ${i}.`,
                [bars(data, {...done, [min]: 'change', [i]: 'done'}, {i})],
                {i, min},
            );
        }
        trace.add('start', 'Последний элемент остался наибольшим, массив упорядочен.', [
            bars(data, range(0, n - 1, 'done')),
        ]);
        return trace.frames;
    },
};

const insertionSort: Algorithm = {
    title: 'Сортировка вставками',
    code: `
for (int i = 1; i < data.Length; i++)
{
    int value = data[i]; //@take
    int j = i - 1;
    while (j >= 0 && data[j] > value) //@compare
    {
        data[j + 1] = data[j]; //@shift
        j--;
    }
    data[j + 1] = value; //@put
}`,
    fields: [numbers],
    run({data: input}) {
        const data: (Num | undefined)[] = toNums(input);
        const n = data.length;
        const trace = new Trace();
        const row = (tones: Partial<Record<number, Tone>>, marks: Record<string, number>) =>
            cells(undefined, toItems(data), tones, {bars: true, marks});
        for (let i = 1; i < n; i++) {
            const taken = data[i]!;
            data[i] = undefined;
            const hand = cells('value', [{id: `hand-${taken.id}`, text: String(taken.value), tone: 'change'}]);
            const sorted = range(0, i, 'done');
            trace.add('take', `Берём ${taken.value}. Слева уже порядок.`, [row(sorted, {i}), hand], {i});
            let j = i - 1;
            while (j >= 0 && data[j]!.value > taken.value) {
                trace.add(
                    'compare',
                    `${data[j]!.value} больше ${taken.value}: освобождаем место.`,
                    [row({...sorted, [j]: 'active'}, {j}), hand],
                    {i, j},
                );
                data[j + 1] = data[j];
                data[j] = undefined;
                trace.add(
                    'shift',
                    `Сдвигаем ${data[j + 1]!.value} вправо.`,
                    [row({...sorted, [j + 1]: 'change'}, {j}), hand],
                    {i, j},
                );
                j--;
            }
            trace.add(
                'compare',
                j < 0 ? 'Слева больше никого нет.' : `${data[j]!.value} не больше ${taken.value}: место найдено.`,
                [row(j < 0 ? sorted : {...sorted, [j]: 'active'}, j < 0 ? {} : {j}), hand],
                {i, j},
            );
            data[j + 1] = taken;
            trace.add(
                'put',
                `Ставим ${taken.value} на место ${j + 1}.`,
                [row({...sorted, [j + 1]: 'change'}, {}), cells('value', [undefined])],
                {i, j},
            );
        }
        trace.add('put', 'Все элементы вставлены, массив упорядочен.', [
            row(range(0, n - 1, 'done'), {}),
            cells('value', [undefined]),
        ]);
        return trace.frames;
    },
};

const half: Omit<Field, 'name' | 'label'> = {kind: 'numbers', min: 1, max: 99, count: [1, 5]};

const isSorted = (data: number[]) => data.every((value, index) => index === 0 || data[index - 1] <= value);

const mergeHalves: Algorithm = {
    title: 'Слияние двух упорядоченных частей',
    code: `
int l = 0, r = 0;
for (int i = 0; i < merged.Length; i++)
{
    bool takeLeft = r == right.Length
        || (l < left.Length && left[l] <= right[r]); //@compare
    merged[i] = takeLeft ? left[l++] : right[r++]; //@take
}`,
    fields: [
        {name: 'data', label: 'left', ...half},
        {name: 'second', label: 'right', ...half},
    ],
    check: ({data, second}) =>
        isSorted(data) && isSorted(second) ? undefined : 'Обе части должны идти по возрастанию.',
    run({data: left, second: right}) {
        const trace = new Trace();
        const merged: {id: string; text: string}[] = [];
        const total = left.length + right.length;
        let l = 0;
        let r = 0;
        const rows = (tones: {left?: Tone; right?: Tone; merged?: Tone} = {}) => [
            cells(
                'left',
                left.map((value, index) => (index < l ? undefined : {id: `l${index}`, text: String(value)})),
                tones.left ? {[l]: tones.left} : {},
                {marks: l < left.length ? {l} : {}},
            ),
            cells(
                'right',
                right.map((value, index) => (index < r ? undefined : {id: `r${index}`, text: String(value)})),
                tones.right ? {[r]: tones.right} : {},
                {marks: r < right.length ? {r} : {}},
            ),
            cells(
                'merged',
                merged,
                {...range(0, merged.length - 1, 'done'), ...(tones.merged ? {[merged.length - 1]: tones.merged} : {})},
                {slots: total},
            ),
        ];
        for (let i = 0; i < total; i++) {
            const takeLeft = r === right.length || (l < left.length && left[l] <= right[r]);
            const note =
                r === right.length
                    ? 'Правая часть закончилась, берём из левой.'
                    : l === left.length
                      ? 'Левая часть закончилась, берём из правой.'
                      : left[l] === right[r]
                        ? `Поровну: ${left[l]} и ${right[r]}. Берём из левой, порядок равных сохранится.`
                        : `Сравниваем ${left[l]} и ${right[r]}: меньше ${takeLeft ? 'левый' : 'правый'}.`;
            trace.add('compare', note, rows({left: 'active', right: 'active'}), {l, r, i});
            const value = takeLeft ? left[l] : right[r];
            merged.push({id: takeLeft ? `l${l++}` : `r${r++}`, text: String(value)});
            trace.add('take', `Записываем ${value} в результат.`, rows({merged: 'change'}), {l, r, i});
        }
        trace.add('take', 'Обе части слиты за один проход.', rows());
        return trace.frames;
    },
};

const partition: Algorithm = {
    title: 'Разбиение вокруг опоры',
    code: `
int pivot = data[^1]; //@pivot
int border = 0;
for (int i = 0; i < data.Length - 1; i++)
    if (data[i] < pivot) //@compare
    {
        (data[i], data[border]) = (data[border], data[i]); //@swap
        border++;
    }
(data[border], data[^1]) = (data[^1], data[border]); //@place`,
    fields: [numbers],
    run({data: input}) {
        const data = toNums(input);
        const last = data.length - 1;
        const pivot = data[last].value;
        const trace = new Trace();
        let border = 0;
        const tones = (extra: Partial<Record<number, Tone>> = {}) => ({
            ...range(0, border - 1, 'done'),
            [last]: 'change' as Tone,
            ...extra,
        });
        trace.add('pivot', `Опора: последний элемент, ${pivot}.`, [bars(data, tones(), {border, pivot: last})], {
            pivot,
            border,
        });
        for (let i = 0; i < last; i++) {
            const {value} = data[i];
            trace.add(
                'compare',
                value < pivot
                    ? `${value} меньше опоры: ему место слева от границы.`
                    : `${value} не меньше опоры: остаётся справа.`,
                [bars(data, tones({[i]: 'active'}), {border, i, pivot: last})],
                {pivot, border, i},
            );
            if (value >= pivot) continue;
            swap(data, i, border);
            border++;
            trace.add(
                'swap',
                i === border - 1
                    ? `${value} уже у границы. Сдвигаем границу.`
                    : `Меняем ${value} с первым из больших и сдвигаем границу.`,
                [bars(data, tones(), {border, i, pivot: last})],
                {pivot, border, i},
            );
        }
        swap(data, border, last);
        trace.add(
            'place',
            `Ставим опору ${pivot} на границу: слева меньшие, справа остальные. Это её окончательное место.`,
            [
                bars(
                    data,
                    {...range(0, border - 1, 'active'), [border]: 'done', ...range(border + 1, last, 'muted')},
                    {border},
                ),
            ],
            {pivot, border},
        );
        return trace.frames;
    },
};

const siftDown: Algorithm = {
    title: 'Просеивание вниз в куче',
    code: `
int i = 0;
while (true)
{
    int child = 2 * i + 1; //@child
    if (child >= heap.Length) break; //@leaf
    if (child + 1 < heap.Length && heap[child + 1] > heap[child])
        child++; //@bigger
    if (heap[i] >= heap[child]) break; //@stop
    (heap[i], heap[child]) = (heap[child], heap[i]); //@swap
    i = child;
}`,
    fields: [{...numbers, count: [3, 10]}],
    run({data: input}) {
        const heap = toNums(input);
        const trace = new Trace();
        const rows = (tones: Partial<Record<number, Tone>>, marks: Record<string, number>): Row[] => [
            {kind: 'tree', items: heap.map((num, at) => ({id: num.id, text: String(num.value), at, tone: tones[at]}))},
            cells('массив', toItems(heap), tones, {marks}),
        ];
        let i = 0;
        for (;;) {
            let child = 2 * i + 1;
            if (child >= heap.length) {
                trace.add('leaf', `У ${heap[i].value} нет детей, ниже опускаться некуда.`, rows({[i]: 'done'}, {i}), {
                    i,
                });
                break;
            }
            const both = child + 1 < heap.length;
            trace.add(
                'child',
                both
                    ? `Дети ${heap[i].value}: ${heap[child].value} и ${heap[child + 1].value}.`
                    : `У ${heap[i].value} один ребёнок: ${heap[child].value}.`,
                rows({[i]: 'change', [child]: 'active', ...(both ? {[child + 1]: 'active'} : {})}, {i, child}),
                {i, child},
            );
            if (both && heap[child + 1].value > heap[child].value) {
                child++;
                trace.add(
                    'bigger',
                    `Больший ребёнок справа: ${heap[child].value}.`,
                    rows({[i]: 'change', [child]: 'active'}, {i, child}),
                    {i, child},
                );
            }
            if (heap[i].value >= heap[child].value) {
                trace.add(
                    'stop',
                    `${heap[i].value} не меньше ${heap[child].value}: порядок восстановлен.`,
                    rows({[i]: 'done'}, {i, child}),
                    {i, child},
                );
                break;
            }
            const [parent, bigger] = [heap[i].value, heap[child].value];
            swap(heap, i, child);
            trace.add(
                'swap',
                `${parent} меньше ${bigger}: меняем их и спускаемся.`,
                rows({[i]: 'done', [child]: 'change'}, {i: child}),
                {i: child},
            );
            i = child;
        }
        return trace.frames;
    },
};

export const sorting: Record<string, Algorithm> = {
    'bubble-sort': bubbleSort,
    'selection-sort': selectionSort,
    'insertion-sort': insertionSort,
    'merge-halves': mergeHalves,
    partition,
    'sift-down': siftDown,
};
