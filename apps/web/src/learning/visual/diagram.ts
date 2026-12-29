import {messages} from '../../locales/index.ts';

/** Parser and layout of the `diagram` lesson block: boxes in layers and arrows between them. */

const kinds = ['class', 'interface', 'abstract', 'record', 'data', 'actor', 'step'] as const;
export type NodeKind = (typeof kinds)[number];

export interface DiagramNode {
    name: string;
    kind: NodeKind;
    /** What this box is in the example, in plain words. */
    about?: string;
    /** Role in the pattern: Strategy, Context. */
    role?: string;
    members: string[];
    layer: number;
}

/** uses: holds or calls; makes: creates or returns; is: implements or inherits. */
export type EdgeKind = 'uses' | 'makes' | 'is';

export interface DiagramEdge {
    from: string;
    to: string;
    kind: EdgeKind;
    label?: string;
}

export interface DiagramStep {
    nodes: string[];
    /** Index of the arrow that lights up. */
    edge?: number;
    /** The answer travels against the arrow. */
    reverse?: boolean;
    note: string;
}

export interface Diagram {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    steps: DiagramStep[];
    caption: string;
}

const arrows: Record<string, EdgeKind> = {'->': 'uses', '..>': 'makes', '=>': 'is'};

function parseNodes(lines: string[]): DiagramNode[] | null {
    const nodes: DiagramNode[] = [];
    let layer = 0;
    let gap = false;
    for (const line of lines) {
        if (!line.trim()) {
            gap = nodes.length > 0;
            continue;
        }
        if (/^\s/.test(line)) {
            const owner = nodes.at(-1);
            if (!owner || gap) return null;
            owner.members.push(line.trim());
            continue;
        }
        if (gap) layer++;
        gap = false;
        const [head, about, role] = line.split('|').map(part => part.trim());
        const match = /^(.*?)(?:\s+<(\w+)>)?$/.exec(head)!;
        const kind = (match[2] ?? 'class') as NodeKind;
        if (!match[1] || !kinds.includes(kind) || nodes.some(node => node.name === match[1])) return null;
        nodes.push({name: match[1], kind, about: about || undefined, role: role || undefined, members: [], layer});
    }
    return nodes;
}

/** Layers of boxes, `---`, arrows, optional `---` with numbered steps, `>` caption. See Docs/13_CONTENT_FORMAT.md. */
export function parseDiagram(source: string): Diagram | null {
    const lines = source.replace(/\r\n/g, '\n').split('\n');
    const captionStart = lines.findIndex(line => line.startsWith('>'));
    if (captionStart < 0) return null;
    const tail = lines.slice(captionStart).filter(line => line.trim());
    if (tail.some(line => !line.startsWith('>'))) return null;
    const caption = tail.map(line => line.slice(1).trim()).join(' ');

    const parts: string[][] = [[]];
    for (const line of lines.slice(0, captionStart)) {
        if (line.trim() === '---') parts.push([]);
        else parts.at(-1)!.push(line);
    }
    if (parts.length < 2 || parts.length > 3 || !caption) return null;

    const nodes = parseNodes(parts[0]);
    if (!nodes || nodes.length < 2) return null;
    const known = (name: string) => nodes.some(node => node.name === name);

    const edges: DiagramEdge[] = [];
    for (const line of parts[1].filter(text => text.trim())) {
        const match = /^(.+?) (->|\.\.>|=>) ([^:]+?)(?:: (.+))?$/.exec(line.trim());
        if (!match || !known(match[1]) || !known(match[3])) return null;
        edges.push({from: match[1], to: match[3], kind: arrows[match[2]], label: match[4]});
    }

    const steps: DiagramStep[] = [];
    for (const line of (parts[2] ?? []).filter(text => text.trim())) {
        const match = /^(\d+)\. ([^:]+): (.+)$/.exec(line.trim());
        if (!match || Number(match[1]) !== steps.length + 1) return null;
        const names = match[2].split(' > ').map(name => name.trim());
        if (names.length > 2 || !names.every(known)) return null;
        const [from, to] = names;
        const straight = edges.findIndex(edge => edge.from === from && edge.to === to);
        const back = edges.findIndex(edge => edge.from === to && edge.to === from);
        if (to && straight < 0 && back < 0) return null;
        steps.push({
            nodes: names,
            edge: to ? (straight >= 0 ? straight : back) : undefined,
            reverse: to !== undefined && straight < 0,
            note: match[3],
        });
    }
    if (steps.length === 1) return null;
    return {nodes, edges, steps, caption};
}

export interface Box {
    node: DiagramNode;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Path {
    edge: DiagramEdge;
    d: string;
    label?: {x: number; y: number; anchor: 'start' | 'middle' | 'end'};
}

export interface Layout {
    /** The picture starts here: a long label can hang to the left of the boxes. */
    left: number;
    width: number;
    height: number;
    boxes: Box[];
    paths: Path[];
}

const margin = 8;
const layerGap = 64;
const boxGap = 24;
const nameWidth = 8.5;
const smallWidth = 7;
const memberWidth = 7.3;

export const boxMetrics = {padding: 12, role: 16, name: 20, about: 17, member: 18, divider: 10} as const;

/** `role` and stereotype share the line over the name. */
export function getHeadline(node: DiagramNode): string | undefined {
    const kind = (messages.lesson.visual.kinds as Record<string, string>)[node.kind];
    return [node.role, kind].filter(Boolean).join(' · ') || undefined;
}

function measure(node: DiagramNode): {width: number; height: number} {
    const {padding, role, name, about, member, divider} = boxMetrics;
    const text = Math.max(
        node.name.length * nameWidth,
        (getHeadline(node)?.length ?? 0) * smallWidth,
        (node.about?.length ?? 0) * smallWidth,
        ...node.members.map(line => line.length * memberWidth),
    );
    const members = node.members.length > 0 ? divider + node.members.length * member : 0;
    return {
        width: Math.max(96, Math.ceil(text) + padding * 2),
        height: padding * 2 + (getHeadline(node) ? role : 0) + name + (node.about ? about : 0) + members - 4,
    };
}

const labelWidth = (label: string | undefined) => (label ? label.length * smallWidth + 20 : 0);

/** Rounded elbow: down, across at `middle`, down. */
function elbow(x1: number, y1: number, x2: number, y2: number, middle: number): string {
    if (Math.abs(x1 - x2) < 1) return `M${x1} ${y1}V${y2}`;
    const side = Math.sign(x2 - x1);
    const down = Math.sign(y2 - y1);
    const radius = Math.min(8, Math.abs(x2 - x1) / 2);
    return (
        `M${x1} ${y1}V${middle - down * radius}Q${x1} ${middle} ${x1 + side * radius} ${middle}` +
        `H${x2 - side * radius}Q${x2} ${middle} ${x2} ${middle + down * radius}V${y2}`
    );
}

type Point = [x: number, y: number];

/** On the line when it is long enough, otherwise on the outer side of the bend. */
function placeLabel(
    label: string | undefined,
    from: Point,
    to: Point,
    middle: number,
    crowded: boolean,
): Path['label'] {
    if (!label) return undefined;
    const [x1, x2] = [from[0], to[0]];
    const side = Math.sign(x2 - x1);
    if (side === 0) return {x: x1, y: middle + 4, anchor: 'middle'};
    // Arrows that meet at one box leave no room near it, so the label stays at the start.
    if (crowded) return {x: x1 - side * 8, y: (from[1] + middle) / 2 + 4, anchor: side > 0 ? 'end' : 'start'};
    if (Math.abs(x2 - x1) > labelWidth(label)) return {x: (x1 + x2) / 2, y: middle + 4, anchor: 'middle'};
    return {x: x2 + side * 8, y: middle + 12, anchor: side > 0 ? 'start' : 'end'};
}

const laneShift = [0, -16, 16];

export function layoutDiagram({nodes, edges}: Diagram): Layout {
    const layers: Box[][] = [];
    for (const node of nodes) (layers[node.layer] ??= []).push({node, x: 0, y: 0, ...measure(node)});

    const edgeBetween = (a: Box, b: Box) =>
        edges.find(
            ({from, to}) =>
                (from === a.node.name && to === b.node.name) || (from === b.node.name && to === a.node.name),
        );
    const gaps = layers.map(boxes =>
        boxes.slice(1).map((box, index) => {
            const edge = edgeBetween(boxes[index], box);
            return edge ? Math.max(48, labelWidth(edge.label)) : boxGap;
        }),
    );
    const widths = layers.map(
        (boxes, layer) =>
            boxes.reduce((sum, box) => sum + box.width, 0) + gaps[layer].reduce((sum, gap) => sum + gap, 0),
    );
    const inner = Math.max(...widths);

    let y = margin;
    for (const [layer, boxes] of layers.entries()) {
        const height = Math.max(...boxes.map(box => box.height));
        let x = margin + (inner - widths[layer]) / 2;
        for (const [index, box] of boxes.entries()) {
            box.x = x;
            box.y = y + (height - box.height) / 2;
            x += box.width + (gaps[layer][index] ?? 0);
        }
        y += height + layerGap;
    }

    const boxes = layers.flat();
    const find = (name: string) => boxes.find(box => box.node.name === name)!;
    const center = (box: Box) => box.x + box.width / 2;

    // Arrows that leave or enter one side of a box spread along it; "is" arrows meet in one point.
    const ports = new Map<string, {key: string; other: number}[]>();
    const portKey = (edge: DiagramEdge, index: number, end: 'from' | 'to') =>
        end === 'to' && edge.kind === 'is' ? `is-${edge.to}` : `${index}-${end}`;
    const vertical = edges
        .map((edge, index) => ({edge, index, from: find(edge.from), to: find(edge.to)}))
        .filter(({from, to}) => from.node.layer !== to.node.layer);
    const sideOf = (box: Box, other: Box) => `${box.node.name}-${other.node.layer > box.node.layer ? 'bottom' : 'top'}`;
    for (const {edge, index, from, to} of vertical) {
        for (const [end, box, other] of [
            ['from', from, to],
            ['to', to, from],
        ] as const) {
            const side = sideOf(box, other);
            const list = ports.get(side) ?? [];
            const key = portKey(edge, index, end);
            const known = list.find(port => port.key === key);
            if (!known) list.push({key, other: end === 'to' && edge.kind === 'is' ? center(box) : center(other)});
            ports.set(side, list);
        }
    }
    const portX = (box: Box, other: Box, key: string) => {
        const list = [...(ports.get(sideOf(box, other)) ?? [])].sort((a, b) => a.other - b.other);
        const place = list.findIndex(port => port.key === key);
        const free = Math.min(box.width - 24, (list.length - 1) * 44);
        return center(box) + (list.length > 1 ? -free / 2 + (free * place) / (list.length - 1) : 0);
    };

    // Level parts of different arrows in one gap take their own lanes; "is" arrows share a line on purpose.
    const lanes = new Map<number, [start: number, end: number][][]>();
    const chooseLane = (gap: number, x1: number, x2: number) => {
        const range: [number, number] = [Math.min(x1, x2), Math.max(x1, x2)];
        const taken = lanes.get(gap) ?? laneShift.map(() => []);
        lanes.set(gap, taken);
        const free = taken.findIndex(lane => lane.every(([start, end]) => range[1] < start - 4 || range[0] > end + 4));
        const lane = Math.max(free, 0);
        taken[lane].push(range);
        return laneShift[lane];
    };

    const paths = edges.map((edge, index): Path => {
        const [from, to] = [find(edge.from), find(edge.to)];
        if (from.node.layer === to.node.layer) {
            const right = to.x > from.x;
            const x1 = right ? from.x + from.width : from.x;
            const x2 = right ? to.x : to.x + to.width;
            const y1 = from.y + from.height / 2;
            const twin = edges.some(other => other.from === edge.to && other.to === edge.from);
            const line = y1 + (twin ? (right ? -8 : 8) : 0);
            const label = {x: (x1 + x2) / 2, y: line + (twin && !right ? 16 : -8), anchor: 'middle' as const};
            return {edge, d: `M${x1} ${line}H${x2}`, label: edge.label ? label : undefined};
        }
        const down = to.node.layer > from.node.layer;
        const x2 = portX(to, from, portKey(edge, index, 'to'));
        const port = portX(from, to, portKey(edge, index, 'from'));
        // A tiny jog looks like a mistake.
        const x1 = Math.abs(port - x2) < 16 ? x2 : port;
        const y1 = down ? from.y + from.height : from.y;
        const y2 = down ? to.y : to.y + to.height;
        const base = down ? y2 - layerGap / 2 : y2 + layerGap / 2;
        const lane = edge.kind === 'is' || x1 === x2 ? 0 : chooseLane(Math.min(from.node.layer, to.node.layer), x1, x2);
        const middle = base + lane;
        const crowded = (ports.get(sideOf(to, from))?.length ?? 1) > 1 && ports.get(sideOf(from, to))?.length === 1;
        return {
            edge,
            d: elbow(x1, y1, x2, y2, middle),
            label: placeLabel(edge.label, [x1, y1], [x2, y2], middle, crowded),
        };
    });

    // Labels beside the arrows may stick out of the layers.
    const ends = paths.flatMap(({edge, label}) => {
        if (!label) return [];
        const size = labelWidth(edge.label);
        const start = label.anchor === 'start' ? label.x : label.x - (label.anchor === 'end' ? size : size / 2);
        return [start, start + size];
    });
    const left = Math.min(0, ...ends.map(end => end - margin / 2));
    const right = Math.max(inner + margin * 2, ...ends.map(end => end + margin / 2));
    return {left, width: right - left, height: y - layerGap + margin, boxes, paths};
}
