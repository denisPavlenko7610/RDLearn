/** Parser and sums of the `capacity` lesson block: layers of a system that must carry a load and fit the budget. */

export interface CapacityLayer {
    name: string;
    min: number;
    max: number;
    /** Requests per second that one machine carries, and what it costs. */
    each: number;
    price: number;
    /** The share of requests that ends here, as in a cache. Such a layer may be absent. */
    stops: number;
}

export interface CapacityPicture {
    task: string;
    load: number;
    budget: number;
    /** The system must also stand when every layer loses a machine. */
    survives: boolean;
    layers: CapacityLayer[];
    caption: string;
}

export interface LayerState {
    load: number;
    /** 1 is a layer without a spare second; `null` is an absent layer. */
    busy: number | null;
}

/** A healthy layer keeps a fifth of its time free: queues grow long before 100%. */
export const healthyShare = 0.8;

/** The task, `---`, `load N`, `budget N` and `survive`, `---`, lines `name | 1..5 | each | price | stops %`, `> caption`. */
export function parseCapacity(source: string): CapacityPicture | null {
    const [task, rules = '', rest = ''] = source.replace(/\r\n/g, '\n').split(/^---\n/m);
    const load = Number(/^load (\d+)$/m.exec(rules)?.[1]);
    const budget = Number(/^budget (\d+)$/m.exec(rules)?.[1]);
    const lines = rest.trim().split('\n');
    const caption = /^> (.+)$/.exec(lines.pop() ?? '')?.[1];
    if (!task.trim() || !load || !budget || !caption || lines.length < 1 || lines.length > 5) return null;
    const layers: CapacityLayer[] = [];
    for (const line of lines) {
        const [name, range = '', each, price, stops = '0'] = line.split('|').map(cell => cell.trim());
        const [, min, max] = /^(\d+)\.\.(\d+)$/.exec(range) ?? [];
        const layer = {name, min: +min, max: +max, each: +each, price: +price, stops: +stops / 100};
        if (!name || !(layer.min < layer.max) || !(layer.each > 0) || !(layer.price >= 0)) return null;
        if (!(layer.stops >= 0 && layer.stops < 1)) return null;
        layers.push(layer);
    }
    const picture = {task: task.trim(), load, budget, survives: /^survive$/m.test(rules), layers, caption};
    const start = layers.map(({min}) => min);
    return !isSolved(picture, start) && hasSolution(picture) ? picture : null;
}

/** What reaches every layer. An overloaded layer lets through only what it managed, a cache lets the rest past. */
export function measure({load, layers}: CapacityPicture, counts: readonly number[], isBroken = false): LayerState[] {
    let left = load;
    return layers.map(({each, stops}, index) => {
        const count = Math.max(0, counts[index] - (isBroken ? 1 : 0));
        const arrived = left;
        if (count === 0 && stops) return {load: arrived, busy: null};
        const served = Math.min(arrived, count * each);
        left = stops ? arrived - served * stops : served;
        return {load: arrived, busy: count ? arrived / (count * each) : Infinity};
    });
}

export const costOf = ({layers}: CapacityPicture, counts: readonly number[]) =>
    layers.reduce((sum, {price}, index) => sum + price * counts[index], 0);

export function isSolved(picture: CapacityPicture, counts: readonly number[]): boolean {
    const fits = (states: LayerState[], limit: number) => states.every(({busy}) => busy === null || busy <= limit);
    return (
        costOf(picture, counts) <= picture.budget &&
        fits(measure(picture, counts), healthyShare) &&
        (!picture.survives || fits(measure(picture, counts, true), 1))
    );
}

function hasSolution(picture: CapacityPicture, counts: number[] = []): boolean {
    const layer = picture.layers[counts.length];
    if (!layer) return isSolved(picture, counts);
    for (let count = layer.min; count <= layer.max; count++) if (hasSolution(picture, [...counts, count])) return true;
    return false;
}
