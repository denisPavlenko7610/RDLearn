import {
    cells,
    range,
    toItems,
    toNums,
    Trace,
    type Algorithm,
    type Field,
    type Item,
    type Num,
    type Row,
    type Tone,
} from '../frames.ts';

const numbers: Field = {name: 'data', label: 'Числа', kind: 'numbers', min: 1, max: 99, count: [2, 10]};

const sensorLoops: Algorithm = {
    title: 'Какой датчик пропустили?',
    fields: [{name: 'size', label: 'Число датчиков (n)', kind: 'number', min: 1, max: 10}],
    code: `
for (int i = 1; i < n; i++) //@strict
    Console.WriteLine(i); //@first

for (int i = 1; i <= n; i++) //@inclusive
    Console.WriteLine(i); //@second`,
    run({size: n}) {
        const trace = new Trace();
        const sensors = Array.from({length: n}, (_, index) => index + 1);
        const rows = (first: number, second: number) => [
            cells('i < n', sensors, range(0, first - 1, 'done')),
            cells('i <= n', sensors, range(0, second - 1, 'done')),
        ];
        for (let i = 1; i <= n; i++) {
            if (i === n) {
                trace.add('strict', `${i} < ${n} — нет. Датчик №${n} пропущен.`, rows(i - 1, 0), {n, i});
                break;
            }
            trace.add('strict', `${i} < ${n} — да. Заходим в цикл.`, rows(i - 1, 0), {n, i});
            trace.add('first', `Выводим номер ${i}. Затем i увеличится на 1.`, rows(i, 0), {n, i});
        }
        for (let i = 1; i <= n; i++) {
            const note = i === n ? 'Равенство подходит, проверяем последний датчик.' : 'Заходим в цикл.';
            trace.add('inclusive', `${i} <= ${n} — да. ${note}`, rows(n - 1, i - 1), {n, i});
            trace.add('second', `Выводим номер ${i}. Затем i увеличится на 1.`, rows(n - 1, i), {n, i});
        }
        trace.add('inclusive', `${n + 1} <= ${n} — нет. Первый цикл вывел ${n - 1} из ${n}, второй — все номера.`,
            rows(n - 1, n), {n, i: n + 1});
        return trace.frames;
    },
};

const runningSum: Algorithm = {
    title: 'Сумма показаний',
    code: `
int sum = 0; //@start
for (int i = 0; i < readings.Length; i++)
    sum += readings[i]; //@add
Console.WriteLine(sum); //@print`,
    fields: [numbers],
    run({data}) {
        const trace = new Trace();
        const row = (at: number) => [
            cells(
                'readings',
                data,
                {...range(0, at - 1, 'done'), [at]: 'active'},
                at < data.length && at >= 0 ? {marks: {i: at}} : {},
            ),
        ];
        let sum = 0;
        trace.add('start', 'До цикла сумма равна нулю.', [cells('readings', data)], {sum});
        data.forEach((value, i) => {
            const before = sum;
            sum += value;
            trace.add('add', `Прибавляем ${value}: ${before} + ${value} = ${sum}.`, row(i), {i, sum});
        });
        trace.add(
            'print',
            `Показания закончились. Ответ: ${sum}.`,
            [cells('readings', data, range(0, data.length - 1, 'done'))],
            {sum},
        );
        return trace.frames;
    },
};

const linearSearch: Algorithm = {
    title: 'Линейный поиск',
    code: `
int place = -1; //@start
for (int i = 0; i < folders.Length; i++)
{
    if (folders[i] == wanted) //@look
    {
        place = i; //@found
        break;
    }
}
return place; //@missing`,
    fields: [
        {name: 'data', label: 'folders', kind: 'numbers', min: 1, max: 200, count: [1, 12]},
        {name: 'target', label: 'wanted', kind: 'number', min: 1, max: 200},
    ],
    run({data, target}) {
        const trace = new Trace();
        const row = (seen: number, tones: Partial<Record<number, Tone>> = {}, marks: Record<string, number> = {}) => [
            cells('folders', data, {...range(0, seen - 1, 'muted'), ...tones}, {marks}),
        ];
        trace.add('start', `Ищем ${target} с самого начала.`, row(0), {looks: 0});
        for (let i = 0; i < data.length; i++) {
            trace.add('look', `Смотрим место ${i}: там ${data[i]}.`, row(i, {[i]: 'active'}, {i}), {looks: i + 1});
            if (data[i] === target) {
                trace.add('found', `Нашли: ${target} на месте ${i}.`, row(i, {[i]: 'done'}, {i}), {looks: i + 1});
                return trace.frames;
            }
        }
        trace.add('missing', `Просмотрели всё: ${target} здесь нет.`, row(data.length), {looks: data.length});
        return trace.frames;
    },
};

const isSorted = (data: number[]) => data.every((value, index) => index === 0 || data[index - 1] <= value);

const binarySearch: Algorithm = {
    title: 'Двоичный поиск',
    code: `
int left = 0, right = journal.Length - 1; //@start
while (left <= right)
{
    int middle = left + (right - left) / 2; //@middle
    if (journal[middle] == wanted) break; //@found
    if (journal[middle] < wanted) left = middle + 1; //@right
    else right = middle - 1; //@left
}`,
    fields: [
        {name: 'data', label: 'journal', kind: 'numbers', min: 1, max: 200, count: [2, 12]},
        {name: 'target', label: 'wanted', kind: 'number', min: 1, max: 200},
    ],
    check: ({data}) => (isSorted(data) ? undefined : 'Двоичный поиск работает только на числах по возрастанию.'),
    run({data, target}) {
        const trace = new Trace();
        let left = 0;
        let right = data.length - 1;
        const row = (tones: Partial<Record<number, Tone>> = {}, extra: Record<string, number> = {}) => [
            cells(
                'journal',
                data,
                {...range(0, left - 1, 'muted'), ...range(right + 1, data.length - 1, 'muted'), ...tones},
                {
                    marks: {...(left <= right ? {left, right} : {}), ...extra},
                    span: left <= right ? [left, right] : undefined,
                },
            ),
        ];
        trace.add('start', `Ищем ${target} на всём отрезке.`, row(), {left, right});
        while (left <= right) {
            const middle = left + Math.floor((right - left) / 2);
            trace.add('middle', `Смотрим в середину: ${data[middle]}.`, row({[middle]: 'active'}, {middle}), {
                left,
                right,
                middle,
            });
            if (data[middle] === target) {
                trace.add('found', `Нашли: ${target} на месте ${middle}.`, row({[middle]: 'done'}, {middle}), {
                    left,
                    right,
                    middle,
                });
                return trace.frames;
            }
            if (data[middle] < target) {
                left = middle + 1;
                trace.add('right', `${data[middle]} меньше ${target}: левая половина больше не нужна.`, row(), {
                    left,
                    right,
                    middle,
                });
            } else {
                right = middle - 1;
                trace.add('left', `${data[middle]} больше ${target}: правая половина больше не нужна.`, row(), {
                    left,
                    right,
                    middle,
                });
            }
        }
        trace.add('start', `Отрезок пуст: числа ${target} здесь нет.`, row(), {left, right});
        return trace.frames;
    },
};

const reverseArray: Algorithm = {
    title: 'Разворот на месте',
    code: `
int left = 0, right = data.Length - 1; //@start
while (left < right) //@check
{
    (data[left], data[right]) = (data[right], data[left]); //@swap
    left++;
    right--;
}`,
    fields: [numbers],
    run({data: input}) {
        const data = toNums(input);
        const trace = new Trace();
        let left = 0;
        let right = data.length - 1;
        const row = (tones: Partial<Record<number, Tone>> = {}) => [
            cells(
                'data',
                toItems(data),
                {...range(0, left - 1, 'done'), ...range(right + 1, data.length - 1, 'done'), ...tones},
                {marks: {left, right}},
            ),
        ];
        trace.add('start', 'Два указателя стоят на краях.', row(), {left, right});
        while (left < right) {
            trace.add(
                'check',
                `Меняем местами ${data[left].value} и ${data[right].value}.`,
                row({[left]: 'active', [right]: 'active'}),
                {left, right},
            );
            [data[left], data[right]] = [data[right], data[left]];
            trace.add('swap', 'Пара на своих местах. Указатели сходятся.', row({[left]: 'change', [right]: 'change'}), {
                left,
                right,
            });
            left++;
            right--;
        }
        const final = [cells('data', toItems(data), range(0, data.length - 1, 'done'), {marks: {left, right}})];
        trace.add(
            'check',
            left === right
                ? 'Указатели встретились: средний элемент уже на месте.'
                : 'Указатели разошлись, массив развёрнут.',
            final,
            {left, right},
        );
        return trace.frames;
    },
};

const insertShift: Algorithm = {
    title: 'Вставка со сдвигом',
    code: `
for (int i = count - 1; i >= position; i--) //@check
    shifts[i + 1] = shifts[i]; //@shift
shifts[position] = value; //@put
count++;`,
    fields: [
        {...numbers, label: 'shifts', count: [1, 9]},
        {name: 'size', label: 'position', kind: 'number', min: 0, max: 9},
        {name: 'target', label: 'value', kind: 'number', min: 1, max: 99},
    ],
    check: ({data, size}) => (size <= data.length ? undefined : 'Место не может быть дальше конца списка.'),
    run({data: input, size: position, target: value}) {
        const data: (Num | undefined)[] = [...toNums(input), undefined];
        const count = input.length;
        const trace = new Trace();
        const row = (tones: Partial<Record<number, Tone>>, marks: Record<string, number> = {}) => [
            cells('shifts', toItems(data), tones, {marks: {position, ...marks}}),
        ];
        trace.add(
            'check',
            `Нужно поставить ${value} на место ${position}. Двигаем с конца, чтобы ничего не затереть.`,
            row({}),
            {count},
        );
        for (let i = count - 1; i >= position; i--) {
            data[i + 1] = data[i];
            data[i] = undefined;
            trace.add(
                'shift',
                `Сдвигаем ${data[i + 1]!.value} с места ${i} на место ${i + 1}.`,
                row({[i + 1]: 'change'}, {i}),
                {count, i},
            );
        }
        data[position] = {id: -1, value};
        const moved = count - position;
        trace.add('put', `Место свободно, ставим ${value}. Сдвигов: ${moved}.`, row({[position]: 'done'}), {
            count: count + 1,
        });
        return trace.frames;
    },
};

const prefixSums: Algorithm = {
    title: 'Префиксные суммы',
    code: `
int[] prefix = new int[energy.Length + 1]; //@start
for (int i = 0; i < energy.Length; i++)
    prefix[i + 1] = prefix[i] + energy[i]; //@add`,
    fields: [{...numbers, label: 'energy', max: 20, count: [2, 8]}],
    run({data}) {
        const trace = new Trace();
        const prefix = [0];
        const rows = (at?: number) => [
            cells('energy', data, at === undefined ? {} : {[at]: 'active'}, at === undefined ? {} : {marks: {i: at}}),
            cells(
                'prefix',
                prefix,
                at === undefined
                    ? range(0, prefix.length - 1, 'done')
                    : {...range(0, prefix.length - 1, 'done'), [at]: 'active', [at + 1]: 'change'},
                {slots: data.length + 1},
            ),
        ];
        trace.add('start', 'Перед первым числом сумма равна нулю.', rows());
        data.forEach((value, i) => {
            prefix.push(prefix[i] + value);
            trace.add('add', `${prefix[i]} + ${value} = ${prefix[i + 1]}: сумма первых ${i + 1}.`, rows(i), {i});
        });
        const n = data.length;
        const from = n > 2 ? 1 : 0;
        const answer = prefix[n] - prefix[from];
        trace.add(
            'add',
            `Теперь сумма отрезка [${from}..${n - 1}] получается одним вычитанием: ${prefix[n]} − ${prefix[from]} = ${answer}.`,
            [
                cells('energy', data, range(from, n - 1, 'done'), {span: [from, n - 1]}),
                cells('prefix', prefix, {[from]: 'active', [n]: 'active'}),
            ],
        );
        return trace.frames;
    },
};

const differenceArray: Algorithm = {
    title: 'Разностный массив',
    code: `
foreach (var (left, right, value) in orders)
{
    diff[left] += value; //@open
    diff[right + 1] -= value; //@close
}
int current = 0;
for (int i = 0; i < light.Length; i++)
{
    current += diff[i];
    light[i] = current; //@write
}`,
    fields: [],
    run() {
        const orders = [
            [1, 3, 2],
            [2, 5, 1],
        ];
        const n = 6;
        const diff = Array<number>(n + 1).fill(0);
        const light: number[] = [];
        const trace = new Trace();
        const rows = (tones: Partial<Record<number, Tone>> = {}, at?: number) => [
            cells('diff', diff, tones, at === undefined ? {} : {marks: {i: at}}),
            cells(
                'light',
                light,
                {...range(0, light.length - 1, 'done'), ...(at === undefined ? {} : {[at]: 'change'})},
                {slots: n + 1},
            ),
        ];
        for (const [left, right, value] of orders) {
            diff[left] += value;
            trace.add(
                'open',
                `Прибавить ${value} на отрезке [${left}..${right}]: ставим +${value} в его начало.`,
                rows({[left]: 'change'}),
                {left, right, value},
            );
            diff[right + 1] -= value;
            trace.add('close', `И −${value} сразу за концом. Сам отрезок не обходим.`, rows({[right + 1]: 'change'}), {
                left,
                right,
                value,
            });
        }
        let current = 0;
        for (let i = 0; i < n; i++) {
            current += diff[i];
            light.push(current);
            trace.add(
                'write',
                diff[i] === 0
                    ? `Метки нет, значение прежнее: ${current}.`
                    : `Метка ${diff[i] > 0 ? '+' : '−'}${Math.abs(diff[i])}: теперь ${current}.`,
                rows({[i]: 'active'}, i),
                {i, current},
            );
        }
        trace.add('write', 'Один проход восстановил все значения, сколько бы приказов ни было.', rows());
        return trace.frames;
    },
};

const rotateMatrix: Algorithm = {
    title: 'Поворот матрицы на 90°',
    code: `
int[,] turned = new int[cols, rows]; //@start
for (int r = 0; r < rows; r++)
    for (int c = 0; c < cols; c++)
        turned[c, rows - 1 - r] = map[r, c]; //@move`,
    fields: [],
    run() {
        const map = [
            [1, 2, 3],
            [4, 5, 6],
        ];
        const [rows, cols] = [map.length, map[0].length];
        const turned: string[][] = Array.from({length: cols}, () => Array<string>(rows).fill(''));
        const trace = new Trace();
        const grid = (title: string, values: (string | number)[][], tone?: [number, number, Tone]): Row => ({
            kind: 'grid',
            title,
            rows: values.map((line, r) =>
                line.map((value, c): Item => ({
                    id: `${r}-${c}`,
                    text: String(value),
                    tone: tone && tone[0] === r && tone[1] === c ? tone[2] : value === '' ? 'muted' : undefined,
                })),
            ),
        });
        trace.add(
            'start',
            'Строки станут столбцами: 2 × 3 превращается в 3 × 2.',
            [grid('map', map), grid('turned', turned)],
            {rows, cols},
        );
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                turned[c][rows - 1 - r] = String(map[r][c]);
                trace.add(
                    'move',
                    `${map[r][c]} из [${r}, ${c}] попадает в [${c}, ${rows - 1 - r}].`,
                    [grid('map', map, [r, c, 'active']), grid('turned', turned, [c, rows - 1 - r, 'change'])],
                    {r, c},
                );
            }
        trace.add('move', 'Первая строка стала последним столбцом.', [grid('map', map), grid('turned', turned)]);
        return trace.frames;
    },
};

const listGrowth: Algorithm = {
    title: 'Как растёт List',
    code: `
void Add(int item)
{
    if (count == items.Length) //@check
        Array.Resize(ref items, Math.Max(4, items.Length * 2)); //@grow
    items[count] = item; //@put
    count++;
}`,
    fields: [{name: 'size', label: 'Сколько добавить', kind: 'number', min: 1, max: 12}],
    run({size}) {
        const trace = new Trace();
        const items: number[] = [];
        let capacity = 0;
        let copies = 0;
        const row = (tones: Partial<Record<number, Tone>> = {}) => [cells('items', items, tones, {slots: capacity})];
        for (let item = 1; item <= size; item++) {
            if (items.length === capacity) {
                trace.add(
                    'check',
                    capacity === 0 ? 'Массива ещё нет.' : `Все ${capacity} мест заняты.`,
                    capacity === 0 ? [] : row(range(0, items.length - 1, 'active')),
                    {count: items.length, capacity, copies},
                );
                copies += items.length;
                capacity = Math.max(4, capacity * 2);
                trace.add(
                    'grow',
                    items.length === 0
                        ? `Берём массив на ${capacity} места.`
                        : `Берём массив на ${capacity} мест и копируем ${items.length}.`,
                    row(range(0, items.length - 1, 'change')),
                    {count: items.length, capacity, copies},
                );
            }
            items.push(item);
            trace.add('put', `Место есть, записываем ${item} сразу.`, row({[item - 1]: 'done'}), {
                count: items.length,
                capacity,
                copies,
            });
        }
        trace.add(
            'put',
            `Добавлений ${size}, копирований ${copies}: в среднем меньше двух на элемент.`,
            row(range(0, size - 1, 'done')),
            {count: size, capacity, copies},
        );
        return trace.frames;
    },
};

export const arrays: Record<string, Algorithm> = {
    'sensor-loops': sensorLoops,
    'running-sum': runningSum,
    'linear-search': linearSearch,
    'binary-search': binarySearch,
    'reverse-array': reverseArray,
    'insert-shift': insertShift,
    'prefix-sums': prefixSums,
    'difference-array': differenceArray,
    'rotate-matrix': rotateMatrix,
    'list-growth': listGrowth,
};
