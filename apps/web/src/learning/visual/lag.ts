/** Parser and minute-long model of the `lag` lesson block: a stream in partitions and a group of workers that read it. */

export interface LagKey {
    name: string;
    /** The part of the stream that shares one key and so lands in one partition. */
    hot: number;
}

export interface LagPicture {
    task: string;
    rate: number;
    speed: number;
    parts: [number, number];
    workers: [number, number];
    /** Messages that may still wait when the minute ends. */
    limit: number;
    /** The first twenty seconds bring this many times more. */
    burst: number;
    keys: LagKey[];
    caption: string;
}

export interface LagSetup {
    parts: number;
    workers: number;
    key: number;
}

export interface LagMinute {
    /** What waits in the whole stream, second by second. */
    line: number[];
    parts: {waits: number; worker: number}[];
}

const minute = 60;
const burstSeconds = 20;

/** The task, `---`, `rate`, `speed`, `limit`, `parts 1..6`, `workers 1..6`, `burst`, `key name | %`, `---`, `> caption`. */
export function parseLag(source: string): LagPicture | null {
    const [task, rules = '', rest = ''] = source.replace(/\r\n/g, '\n').split(/^---\n/m);
    const number = (name: string) => Number(new RegExp(`^${name} (\\d+)$`, 'm').exec(rules)?.[1] ?? NaN);
    const range = (name: string): [number, number] => {
        const [, from, to] = new RegExp(`^${name} (\\d+)\\.\\.(\\d+)$`, 'm').exec(rules) ?? [];
        return [Number(from), Number(to)];
    };
    const keys = [...rules.matchAll(/^key (.+?) \| (\d+)$/gm)].map(([, name, hot]) => ({name, hot: +hot / 100}));
    const caption = /^> (.+)$/m.exec(rest)?.[1];
    const picture = {
        task: task.trim(),
        rate: number('rate'),
        speed: number('speed'),
        limit: number('limit'),
        burst: number('burst') || 1,
        parts: range('parts'),
        workers: range('workers'),
        keys: keys.length ? keys : [{name: '', hot: 0}],
        caption: caption ?? '',
    };
    const {rate, speed, limit, parts, workers} = picture;
    const isRange = ([from, to]: [number, number]) => from >= 1 && from <= to && to <= 8;
    if (!picture.task || !caption || !(rate > 0) || !(speed > 0) || !(limit >= 0)) return null;
    if (!isRange(parts) || !isRange(workers) || keys.some(({hot}) => hot >= 1)) return null;
    const start = {parts: parts[0], workers: workers[0], key: 0};
    return !isReached(picture, start) && hasSolution(picture) ? picture : null;
}

/** One partition is read by one worker of the group, and a worker may read several. */
export function runMinute({rate, speed, burst, keys}: LagPicture, {parts, workers, key}: LagSetup): LagMinute {
    const {hot} = keys[key];
    const waits = Array<number>(parts).fill(0);
    const line = [0];
    for (let second = 0; second < minute; second++) {
        const arrived = rate * (second < burstSeconds ? burst : 1);
        const left = Array<number>(workers).fill(speed);
        waits.forEach((before, part) => {
            const share = (1 - hot) / parts + (part === 0 ? hot : 0);
            const read = Math.min(before + arrived * share, left[part % workers]);
            left[part % workers] -= read;
            waits[part] = before + arrived * share - read;
        });
        line.push(waits.reduce((sum, count) => sum + count, 0));
    }
    return {line, parts: waits.map((count, part) => ({waits: count, worker: part % workers}))};
}

export const idleWorkers = ({parts, workers}: LagSetup) => Math.max(0, workers - parts);

export function isReached(picture: LagPicture, setup: LagSetup): boolean {
    return idleWorkers(setup) === 0 && (runMinute(picture, setup).line.at(-1) ?? 0) <= picture.limit + 0.5;
}

function hasSolution(picture: LagPicture): boolean {
    const {parts, workers, keys} = picture;
    for (let part = parts[0]; part <= parts[1]; part++)
        for (let worker = workers[0]; worker <= workers[1]; worker++)
            if (keys.some((_, key) => isReached(picture, {parts: part, workers: worker, key}))) return true;
    return false;
}
