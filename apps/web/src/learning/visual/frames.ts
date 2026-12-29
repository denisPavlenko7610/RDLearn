/** Model of a step-by-step picture. Nothing here needs a browser: content tools and tests read it too. */

/** active: looked at now; change: just written or moved; done: final; muted: out of play. */
export type Tone = 'active' | 'change' | 'done' | 'muted';

export interface Item {
    /** Stays with the value, so that a swap moves the picture instead of repainting it. */
    id: string | number;
    text: string;
    tone?: Tone;
}

export interface Slot extends Item {
    at: number;
}

export type Row =
    /** An array. `slots` shows free cells, `marks` are the named indexes under it. */
    | {
          kind: 'cells';
          title?: string;
          items: Slot[];
          slots: number;
          marks?: Record<string, number>;
          bars?: boolean;
          /** Cells between the two indexes, both included, stand on a common background. */
          span?: [number, number];
      }
    /** Named rows of values: buckets of a hash table, a dictionary, a call stack. */
    | {kind: 'groups'; title?: string; groups: {label: string; tone?: Tone; items: Item[]}[]}
    /** A linked list. `arrows[i]` stands between the nodes i and i + 1; `loop` is the node the last one points at. */
    | {
          kind: 'links';
          title?: string;
          items: Item[];
          arrows: ('next' | 'back' | 'none')[];
          loop?: number;
          marks?: Record<string, number>;
      }
    /** A binary tree: the children of the node `at` are `2 * at + 1` and `2 * at + 2`. */
    | {kind: 'tree'; title?: string; items: Slot[]}
    | {kind: 'grid'; title?: string; rows: Item[][]};

export interface Frame {
    /** Name of the highlighted code line, see `readCode`. */
    line: string;
    note: string;
    rows: Row[];
    values: [name: string, value: string | number][];
}

export interface VisualInput {
    data: number[];
    second: number[];
    target: number;
    size: number;
    text: string;
}

export interface Field {
    name: keyof VisualInput;
    label: string;
    kind: 'numbers' | 'number' | 'text';
    /** Bounds of a value; for text, of its length. */
    min: number;
    max: number;
    /** Bounds of the length of a list. */
    count?: [number, number];
    /** Characters allowed in a text. */
    pattern?: RegExp;
}

export interface Algorithm {
    title: string;
    /** C# with `//@name` at the end of the lines that the frames point at. */
    code: string;
    fields: Field[];
    /** Extra rule for the whole input; returns the reason in Russian. */
    check?: (input: VisualInput) => string | undefined;
    run: (input: VisualInput) => Frame[];
}

export const emptyInput: VisualInput = {data: [], second: [], target: 0, size: 0, text: ''};

const marker = /\s*\/\/@([\w-]+)$/;

/** Splits the code into plain text and the numbers of the named lines. */
export function readCode(code: string): {text: string; lines: Record<string, number>} {
    const lines: Record<string, number> = {};
    const text = code
        .trim()
        .split('\n')
        .map((line, index) => {
            const name = marker.exec(line)?.[1];
            if (name) lines[name] = index;
            return line.replace(marker, '');
        })
        .join('\n');
    return {text, lines};
}

/** Builds an array row; `tones` colours cells by index. */
export function cells(
    title: string | undefined,
    values: readonly (Item | string | number | undefined)[],
    tones: Partial<Record<number, Tone>> = {},
    rest: Partial<Omit<Extract<Row, {kind: 'cells'}>, 'kind' | 'title' | 'items'>> = {},
): Row {
    const items = values.flatMap((value, at): Slot[] => {
        if (value === undefined) return [];
        const item = typeof value === 'object' ? value : {id: at, text: String(value)};
        return [{...item, at, tone: tones[at] ?? item.tone}];
    });
    return {kind: 'cells', title, items, slots: Math.max(values.length, 1), ...rest};
}

/** Numbers that keep their identity while an algorithm moves them. */
export interface Num {
    id: number;
    value: number;
}

export const toNums = (data: readonly number[]): Num[] => data.map((value, id) => ({id, value}));

export const toItems = (nums: readonly (Num | undefined)[]): (Item | undefined)[] =>
    nums.map(num => num && {id: num.id, text: String(num.value)});

/** `{3: 'done', 4: 'done'}` for a range of indexes, both ends included. */
export function range(from: number, to: number, tone: Tone): Partial<Record<number, Tone>> {
    const tones: Partial<Record<number, Tone>> = {};
    for (let index = from; index <= to; index++) tones[index] = tone;
    return tones;
}

export class Trace {
    readonly frames: Frame[] = [];

    add(line: string, note: string, rows: Row[], values: Record<string, string | number | undefined> = {}): void {
        this.frames.push({
            line,
            note,
            rows,
            values: Object.entries(values).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])),
        });
    }
}
