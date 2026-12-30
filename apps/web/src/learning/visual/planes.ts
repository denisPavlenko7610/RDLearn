// Pictures of game math: points on a grid that the learner drags, and the numbers that follow them.
import {messages} from '../../locales/index.ts';

export interface Point {
    x: number;
    y: number;
}

export type Tone = 'plain' | 'active' | 'change' | 'done' | 'muted';

/** `y` grows upwards here, as in Unity and in school; the component turns it over for the screen. */
export type Shape =
    | {kind: 'line'; from: Point; to: Point; tone: Tone; dashed?: boolean; arrow?: boolean; label?: string}
    | {kind: 'circle'; center: Point; radius: number; tone: Tone; filled?: boolean}
    | {kind: 'box'; center: Point; half: Point; tone: Tone; filled?: boolean}
    | {kind: 'path'; points: Point[]; tone: Tone; dashed?: boolean; closed?: boolean}
    | {kind: 'dot'; at: Point; tone: Tone; label?: string};

/** One line under the picture: what is counted, how and what came out. */
export interface Fact {
    name: string;
    count?: string;
    value: string;
    tone?: Tone;
}

interface Slider {
    name: string;
    label: string;
    min: number;
    max: number;
    step: number;
    value: number;
    unit?: string;
}

interface Handle {
    name: string;
    at: Point;
    /** The point stays on the horizontal axis. */
    axis?: boolean;
}

type Points = Record<string, Point>;
type Values = Record<string, number>;

export interface Plane {
    title: string;
    points: Handle[];
    sliders?: Slider[];
    draw(points: Points, values: Values): {shapes: Shape[]; facts: Fact[]};
}

/** Half of the visible grid. */
export const view = {x: 7, y: 4.5};

const text = messages.lesson.visual.planes;
const zero: Point = {x: 0, y: 0};
const add = (a: Point, b: Point): Point => ({x: a.x + b.x, y: a.y + b.y});
const subtract = (a: Point, b: Point): Point => ({x: a.x - b.x, y: a.y - b.y});
const scale = (a: Point, by: number): Point => ({x: a.x * by, y: a.y * by});
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const length = (a: Point) => Math.hypot(a.x, a.y);
const unit = (a: Point) => (length(a) ? scale(a, 1 / length(a)) : zero);
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;
const direction = (degrees: number): Point => ({x: Math.cos(toRadians(degrees)), y: Math.sin(toRadians(degrees))});
const lerp = (a: Point, b: Point, t: number) => add(a, scale(subtract(b, a), t));

/** Two decimals at most, as the lessons print them. */
export const show = (value: number) => String(Math.round(value * 100) / 100 || 0).replace('-', '−');
const pair = ({x, y}: Point) => `(${show(x)}; ${show(y)})`;
/** A negative number inside a sum or a product. */
const wrap = (value: number) => (value < 0 ? `(${show(value)})` : show(value));

const line = (from: Point, to: Point, tone: Tone, more: Partial<Extract<Shape, {kind: 'line'}>> = {}): Shape => ({
    kind: 'line',
    from,
    to,
    tone,
    ...more,
});
const arrow = (from: Point, to: Point, tone: Tone, label?: string) => line(from, to, tone, {arrow: true, label});
const arc = (center: Point, radius: number, from: number, to: number, tone: Tone): Shape => ({
    kind: 'path',
    tone,
    points: Array.from({length: 25}, (_, i) => add(center, scale(direction(from + ((to - from) * i) / 24), radius))),
});

/** The turn from one direction to another, −180…180. */
const turn = (a: Point, b: Point) => toDegrees(Math.atan2(cross(a, b), dot(a, b)));

const slider = (
    name: string,
    label: string,
    [min, max, step]: [number, number, number],
    value: number,
    unit = '',
): Slider => ({name, label, min, max, step, value, unit});

export const planes: Readonly<Record<string, Plane>> = {
    axis: {
        title: text.axis,
        points: [
            {name: 'A', at: {x: -2, y: 0}, axis: true},
            {name: 'B', at: {x: 5, y: 0}, axis: true},
        ],
        draw: ({A, B}) => ({
            shapes: [line(A, B, 'active', {arrow: true})],
            facts: [
                {name: 'B − A', count: `${show(B.x)} − ${wrap(A.x)}`, value: show(B.x - A.x)},
                {name: text.distance, count: `|${show(B.x - A.x)}|`, value: show(Math.abs(B.x - A.x)), tone: 'done'},
                {name: text.where, value: B.x === A.x ? text.same : B.x > A.x ? text.right : text.left},
            ],
        }),
    },
    distance: {
        title: text.distanceTitle,
        points: [
            {name: 'A', at: {x: -2, y: -1}},
            {name: 'B', at: {x: 2, y: 2}},
        ],
        draw: ({A, B}) => {
            const d = subtract(B, A);
            const corner = {x: B.x, y: A.y};
            return {
                shapes: [
                    line(A, corner, 'change', {dashed: true, label: show(Math.abs(d.x))}),
                    line(corner, B, 'change', {dashed: true, label: show(Math.abs(d.y))}),
                    line(A, B, 'active'),
                ],
                facts: [
                    {name: text.sides, count: 'B − A', value: pair(d), tone: 'change'},
                    {name: text.square, count: `${wrap(d.x)}² + ${wrap(d.y)}²`, value: show(dot(d, d))},
                    {name: text.distance, count: `√${show(dot(d, d))}`, value: show(length(d)), tone: 'active'},
                ],
            };
        },
    },
    sum: {
        title: text.sum,
        points: [
            {name: 'a', at: {x: 3, y: 1}},
            {name: 'b', at: {x: 1, y: 2}},
        ],
        draw: ({a, b}) => ({
            shapes: [
                arrow(zero, a, 'active'),
                arrow(zero, b, 'change'),
                line(a, add(a, b), 'change', {dashed: true}),
                arrow(zero, add(a, b), 'done', 'a + b'),
            ],
            facts: [
                {
                    name: 'a + b',
                    count: `(${show(a.x)} + ${wrap(b.x)}; ${show(a.y)} + ${wrap(b.y)})`,
                    value: pair(add(a, b)),
                    tone: 'done',
                },
                {name: 'a − b', value: pair(subtract(a, b))},
                {name: '|a + b|', value: show(length(add(a, b)))},
            ],
        }),
    },
    normalize: {
        title: text.normalize,
        points: [{name: 'v', at: {x: 3, y: 3}}],
        draw: ({v}) => ({
            shapes: [
                {kind: 'circle', center: zero, radius: 1, tone: 'muted'},
                arrow(zero, v, 'active'),
                arrow(zero, unit(v), 'done'),
            ],
            facts: [
                {name: text.length, count: `√(${wrap(v.x)}² + ${wrap(v.y)}²)`, value: show(length(v)), tone: 'active'},
                length(v)
                    ? {
                          name: text.unit,
                          count: `(${show(v.x)} / ${show(length(v))}; ${show(v.y)} / ${show(length(v))})`,
                          value: pair(unit(v)),
                          tone: 'done',
                      }
                    : {name: text.unit, value: text.noDirection},
            ],
        }),
    },
    step: {
        title: text.step,
        points: [
            {name: 'A', at: {x: -4, y: -1}},
            {name: 'B', at: {x: 4, y: 2}},
        ],
        sliders: [slider('step', text.stepLength, [0.5, 10, 0.5], 3)],
        draw: ({A, B}, {step}) => {
            const way = length(subtract(B, A));
            const next = way <= step ? B : add(A, scale(unit(subtract(B, A)), step));
            return {
                shapes: [
                    line(A, B, 'muted', {dashed: true}),
                    arrow(A, next, 'active'),
                    {kind: 'dot', at: next, tone: 'done'},
                ],
                facts: [
                    {name: text.remaining, value: show(way)},
                    way <= step
                        ? {name: text.verdict, count: `${show(way)} ≤ ${show(step)}`, value: text.arrived, tone: 'done'}
                        : {name: text.next, count: `A + ${text.unit} · ${show(step)}`, value: pair(next), tone: 'done'},
                ],
            };
        },
    },
    lerp: {
        title: text.lerp,
        points: [
            {name: 'A', at: {x: -5, y: -2}},
            {name: 'B', at: {x: 5, y: 2}},
        ],
        sliders: [slider('t', 't', [0, 1, 0.05], 0.25)],
        draw: ({A, B}, {t}) => {
            const at = lerp(A, B, t);
            return {
                shapes: [line(A, B, 'muted'), line(A, at, 'active'), {kind: 'dot', at, tone: 'done'}],
                facts: [
                    {name: 'x', count: `${show(A.x)} + (${show(B.x)} − ${wrap(A.x)}) · ${show(t)}`, value: show(at.x)},
                    {name: 'y', count: `${show(A.y)} + (${show(B.y)} − ${wrap(A.y)}) · ${show(t)}`, value: show(at.y)},
                    {name: text.passed, value: `${show(t * 100)}%`, tone: 'done'},
                ],
            };
        },
    },
    ease: {
        title: text.ease,
        points: [],
        sliders: [slider('t', 't', [0, 1, 0.05], 0.25)],
        draw: (_, {t}) => {
            const corner = {x: -6, y: -3};
            const place = (x: number, y: number) => add(corner, {x: x * 6, y: y * 6});
            const smooth = t * t * (3 - 2 * t);
            const track = (y: number, at: number, tone: Tone): Shape[] => [
                line({x: 1.5, y}, {x: 6.5, y}, 'muted'),
                {kind: 'dot', at: {x: 1.5 + 5 * at, y}, tone},
            ];
            const samples = Array.from({length: 31}, (_, i) => i / 30);
            return {
                shapes: [
                    line(place(0, 0), place(1, 0), 'muted'),
                    line(place(0, 0), place(0, 1), 'muted'),
                    line(place(0, 0), place(1, 1), 'change', {dashed: true}),
                    {kind: 'path', tone: 'done', points: samples.map(x => place(x, x * x * (3 - 2 * x)))},
                    {kind: 'dot', at: place(t, t), tone: 'change'},
                    {kind: 'dot', at: place(t, smooth), tone: 'done'},
                    ...track(1.5, t, 'change'),
                    ...track(-0.5, smooth, 'done'),
                ],
                facts: [
                    {name: text.even, value: show(t), tone: 'change'},
                    {name: 'SmoothStep', count: 't · t · (3 − 2 · t)', value: show(smooth), tone: 'done'},
                ],
            };
        },
    },
    circle: {
        title: text.circle,
        points: [],
        sliders: [slider('angle', text.angle, [0, 360, 5], 30, '°')],
        draw: (_, {angle}) => {
            const radius = 3.5;
            const at = scale(direction(angle), radius);
            return {
                shapes: [
                    {kind: 'circle', center: zero, radius, tone: 'muted'},
                    arc(zero, 0.9, 0, angle, 'active'),
                    line(zero, at, 'active'),
                    line(zero, {x: at.x, y: 0}, 'change', {label: 'cos'}),
                    line({x: at.x, y: 0}, at, 'done', {label: 'sin'}),
                    {kind: 'dot', at, tone: 'active'},
                ],
                facts: [
                    {
                        name: text.radians,
                        count: `${show(angle)} · π / 180`,
                        value: show(toRadians(angle)),
                        tone: 'active',
                    },
                    {name: 'x = cos', value: show(direction(angle).x), tone: 'change'},
                    {name: 'y = sin', value: show(direction(angle).y), tone: 'done'},
                ],
            };
        },
    },
    aim: {
        title: text.aim,
        points: [
            {name: text.tower, at: {x: -1, y: -1}},
            {name: text.target, at: {x: 3, y: 2}},
        ],
        draw: points => {
            const [tower, target] = Object.values(points);
            const d = subtract(target, tower);
            const angle = toDegrees(Math.atan2(d.y, d.x));
            return {
                shapes: [
                    line(tower, add(tower, {x: 3, y: 0}), 'muted', {dashed: true}),
                    arrow(tower, target, 'active'),
                    arc(tower, 1.2, 0, angle, 'done'),
                ],
                facts: [
                    {name: text.toTarget, value: pair(d), tone: 'active'},
                    {name: `Atan2(${show(d.y)}; ${show(d.x)})`, value: `${show(angle)}°`, tone: 'done'},
                ],
            };
        },
    },
    rotate: {
        title: text.rotate,
        points: [{name: 'v', at: {x: 3, y: 1}}],
        sliders: [slider('angle', text.angle, [-180, 180, 15], 90, '°')],
        draw: ({v}, {angle}) => {
            const {x: cos, y: sin} = direction(angle);
            const turned = {x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos};
            const start = toDegrees(Math.atan2(v.y, v.x));
            return {
                shapes: [
                    arc(zero, Math.min(1.2, length(v)), start, start + angle, 'change'),
                    arrow(zero, v, 'active'),
                    arrow(zero, turned, 'done'),
                ],
                facts: [
                    {
                        name: 'x · cos − y · sin',
                        count: `${show(v.x)} · ${wrap(cos)} − ${wrap(v.y)} · ${wrap(sin)}`,
                        value: show(turned.x),
                        tone: 'done',
                    },
                    {
                        name: 'x · sin + y · cos',
                        count: `${show(v.x)} · ${wrap(sin)} + ${wrap(v.y)} · ${wrap(cos)}`,
                        value: show(turned.y),
                        tone: 'done',
                    },
                    {name: text.length, value: text.unchanged(show(length(v)))},
                ],
            };
        },
    },
    dot: {
        title: text.dot,
        points: [
            {name: 'a', at: {x: 4, y: 0}},
            {name: 'b', at: {x: 2, y: 2}},
        ],
        draw: ({a, b}) => {
            const product = dot(a, b);
            const shadow = length(a) ? scale(unit(a), dot(unit(a), b)) : zero;
            return {
                shapes: [
                    line(b, shadow, 'muted', {dashed: true}),
                    arrow(zero, a, 'active'),
                    arrow(zero, b, 'change'),
                    line(zero, shadow, 'done'),
                ],
                facts: [
                    {
                        name: 'Dot(a, b)',
                        count: `${show(a.x)} · ${wrap(b.x)} + ${wrap(a.y)} · ${wrap(b.y)}`,
                        value: show(product),
                        tone: 'done',
                    },
                    {name: text.between, value: `${show(Math.abs(turn(a, b)))}°`},
                    {name: text.verdict, value: product > 0 ? text.ahead : product < 0 ? text.behind : text.across},
                ],
            };
        },
    },
    vision: {
        title: text.vision,
        points: [
            {name: text.guard, at: {x: -3, y: -1}},
            {name: text.enemy, at: {x: 1, y: 1}},
        ],
        sliders: [
            slider('look', text.look, [-180, 180, 15], 15, '°'),
            slider('fov', text.fov, [30, 180, 15], 90, '°'),
            slider('radius', text.radius, [1, 8, 0.5], 5.5),
        ],
        draw: (points, {look, fov, radius}) => {
            const [guard, enemy] = Object.values(points);
            const d = subtract(enemy, guard);
            const cos = dot(unit(d), direction(look));
            const border = Math.cos(toRadians(fov / 2));
            const near = length(d) <= radius;
            const inside = length(d) > 0 && cos >= border;
            const cone = arc(guard, radius, look - fov / 2, look + fov / 2, near && inside ? 'active' : 'muted');
            return {
                shapes: [
                    {
                        ...cone,
                        points: [guard, ...(cone as Extract<Shape, {kind: 'path'}>).points],
                        closed: true,
                    } as Shape,
                    arrow(guard, add(guard, direction(look)), 'done'),
                    line(guard, enemy, 'change', {dashed: true}),
                ],
                facts: [
                    {
                        name: text.distance,
                        count: `${show(length(d))} ≤ ${show(radius)}`,
                        value: near ? text.near : text.far,
                    },
                    {
                        name: 'Dot',
                        count: `${show(cos)} ≥ ${show(border)}`,
                        value: inside ? text.inCone : text.outOfCone,
                    },
                    {
                        name: text.verdict,
                        value: near && inside ? text.sees : text.blind,
                        tone: near && inside ? 'active' : 'done',
                    },
                ],
            };
        },
    },
    side: {
        title: text.side,
        points: [
            {name: text.course, at: {x: 0, y: 3}},
            {name: text.target, at: {x: 3, y: 2}},
        ],
        draw: points => {
            const [course, target] = Object.values(points);
            const product = cross(course, target);
            return {
                shapes: [
                    line(scale(unit(course), -8), scale(unit(course), 8), 'muted', {dashed: true}),
                    arrow(zero, course, 'active'),
                    arrow(zero, target, 'change'),
                ],
                facts: [
                    {
                        name: 'Cross',
                        count: `${show(course.x)} · ${wrap(target.y)} − ${wrap(course.y)} · ${wrap(target.x)}`,
                        value: show(product),
                        tone: 'done',
                    },
                    {name: text.verdict, value: product > 0 ? text.toLeft : product < 0 ? text.toRight : text.straight},
                ],
            };
        },
    },
    circles: {
        title: text.circles,
        points: [
            {name: 'A', at: {x: -2, y: 0}},
            {name: 'B', at: {x: 2, y: 1}},
        ],
        sliders: [
            slider('ra', text.radiusOf('A'), [0.5, 3, 0.5], 2),
            slider('rb', text.radiusOf('B'), [0.5, 3, 0.5], 1.5),
        ],
        draw: ({A, B}, {ra, rb}) => {
            const distance = length(subtract(B, A));
            const hit = distance <= ra + rb;
            const tone = hit ? 'active' : 'muted';
            return {
                shapes: [
                    {kind: 'circle', center: A, radius: ra, tone, filled: true},
                    {kind: 'circle', center: B, radius: rb, tone, filled: true},
                    line(A, B, 'change', {dashed: true}),
                ],
                facts: [
                    {name: text.distance, value: show(distance), tone: 'change'},
                    {name: text.radii, count: `${show(ra)} + ${show(rb)}`, value: show(ra + rb)},
                    {
                        name: text.verdict,
                        value: hit ? text.touch(show(ra + rb - distance)) : text.apart,
                        tone: hit ? 'active' : 'done',
                    },
                ],
            };
        },
    },
    boxes: {
        title: text.boxes,
        points: [
            {name: 'A', at: {x: -1.5, y: 0}},
            {name: 'B', at: {x: 2, y: 1.5}},
        ],
        draw: ({A, B}) => {
            const [a, b] = [
                {x: 2, y: 1},
                {x: 1.5, y: 1.5},
            ];
            const overlap = (axis: 'x' | 'y') => a[axis] + b[axis] - Math.abs(A[axis] - B[axis]);
            const [x, y] = [overlap('x'), overlap('y')];
            const hit = x > 0 && y > 0;
            const tone = hit ? 'active' : 'muted';
            const verdict = (value: number) => (value > 0 ? text.overlap(show(value)) : text.gap);
            return {
                shapes: [
                    {kind: 'box', center: A, half: a, tone, filled: true},
                    {kind: 'box', center: B, half: b, tone, filled: true},
                    ...[A, B].map((at, i): Shape => {
                        const half = [a, b][i].x;
                        return line({x: at.x - half, y: -4.2}, {x: at.x + half, y: -4.2}, i ? 'change' : 'done');
                    }),
                ],
                facts: [
                    {name: text.axisName('x'), count: `2 + 1.5 − ${show(Math.abs(A.x - B.x))}`, value: verdict(x)},
                    {name: text.axisName('y'), count: `1 + 1.5 − ${show(Math.abs(A.y - B.y))}`, value: verdict(y)},
                    {name: text.verdict, value: hit ? text.collide : text.apart, tone: hit ? 'active' : 'done'},
                ],
            };
        },
    },
    ray: {
        title: text.ray,
        points: [
            {name: text.eye, at: {x: -5, y: -2}},
            {name: text.beam, at: {x: -2, y: -0.5}},
            {name: text.sphere, at: {x: 3, y: 1}},
        ],
        sliders: [slider('radius', text.ballRadius, [0.5, 2, 0.5], 1.5)],
        draw: (points, {radius}) => {
            const [eye, beam, ball] = Object.values(points);
            const way = unit(subtract(beam, eye));
            const along = dot(subtract(ball, eye), way);
            const nearest = add(eye, scale(way, Math.max(0, along)));
            const miss = length(subtract(ball, nearest));
            const hit = length(way) > 0 && miss <= radius;
            const enter = Math.max(0, along - Math.sqrt(Math.max(0, radius * radius - miss * miss)));
            return {
                shapes: [
                    line(eye, add(eye, scale(way, 20)), 'muted', {dashed: true}),
                    {kind: 'circle', center: ball, radius, tone: hit ? 'active' : 'muted', filled: true},
                    line(nearest, ball, 'change', {dashed: true}),
                    arrow(eye, beam, 'done'),
                    hit
                        ? {kind: 'dot', at: add(eye, scale(way, enter)), tone: 'active'}
                        : {kind: 'dot', at: nearest, tone: 'change'},
                ],
                facts: [
                    {name: text.along, count: 'Dot', value: show(along), tone: 'done'},
                    {
                        name: text.miss,
                        count: `${show(miss)} ${hit ? '≤' : '>'} ${show(radius)}`,
                        value: hit ? text.hit : text.past,
                        tone: 'change',
                    },
                    hit
                        ? {name: text.enter, value: show(enter), tone: 'active'}
                        : {name: text.verdict, value: along < 0 ? text.behindRay : text.past},
                ],
            };
        },
    },
    reflect: {
        title: text.reflect,
        points: [{name: text.ball, at: {x: -4, y: 3}}],
        sliders: [slider('tilt', text.tilt, [-60, 60, 15], 0, '°')],
        draw: (points, {tilt}) => {
            const [ball] = Object.values(points);
            const wall = direction(tilt);
            const normal = direction(tilt + 90);
            const speed = scale(ball, -1);
            const into = dot(speed, normal);
            const out = into < 0 ? subtract(speed, scale(normal, 2 * into)) : speed;
            return {
                shapes: [
                    line(scale(wall, -7), scale(wall, 7), 'plain'),
                    arrow(zero, scale(normal, 1.5), 'done', 'n'),
                    arrow(ball, zero, 'active', 'v'),
                    into < 0 ? arrow(zero, out, 'change', 'v′') : line(zero, zero, 'muted'),
                ],
                facts: [
                    {name: text.into, count: 'Dot(v, n)', value: show(into), tone: 'done'},
                    into < 0
                        ? {name: 'v′', count: 'v − n · 2 · Dot(v, n)', value: pair(out), tone: 'change'}
                        : {name: text.verdict, value: text.fromWall},
                ],
            };
        },
    },
    slide: {
        title: text.slide,
        points: [{name: text.ball, at: {x: -3, y: 3}}],
        sliders: [slider('tilt', text.tilt, [-60, 60, 15], 0, '°')],
        draw: (points, {tilt}) => {
            const [ball] = Object.values(points);
            const wall = direction(tilt);
            const normal = direction(tilt + 90);
            const move = scale(ball, -1);
            const into = dot(move, normal);
            const out = into < 0 ? subtract(move, scale(normal, into)) : move;
            return {
                shapes: [
                    line(scale(wall, -8), scale(wall, 8), 'plain'),
                    arrow(zero, scale(normal, 1.5), 'done', 'n'),
                    arrow(ball, zero, 'active', text.wanted),
                    into < 0 ? arrow(zero, out, 'change', text.went) : line(zero, zero, 'muted'),
                ],
                facts: [
                    {name: text.into, count: 'Dot(v, n)', value: show(into), tone: 'done'},
                    into < 0
                        ? {name: text.went, count: 'v − n · Dot(v, n)', value: pair(out), tone: 'change'}
                        : {name: text.verdict, value: text.fromWall},
                ],
            };
        },
    },
    balance: {
        title: text.balance,
        points: [
            {name: 'A', at: {x: -1.5, y: 0}, axis: true},
            {name: 'B', at: {x: 4, y: 0}, axis: true},
        ],
        sliders: [slider('ma', text.massOf('A'), [1, 10, 1], 4), slider('mb', text.massOf('B'), [1, 10, 1], 1)],
        draw: ({A, B}, {ma, mb}) => {
            const center = {x: (A.x * ma + B.x * mb) / (ma + mb), y: 0};
            const [left, right] = [-2, 2];
            const falls = center.x < left ? text.fallsLeft : center.x > right ? text.fallsRight : undefined;
            const weight = (at: Point, mass: number): Shape => ({
                kind: 'circle',
                center: at,
                radius: 0.3 + mass * 0.07,
                tone: 'active',
                filled: true,
            });
            return {
                shapes: [
                    line({x: -7, y: 0}, {x: 7, y: 0}, 'plain'),
                    {
                        kind: 'path',
                        tone: falls ? 'muted' : 'done',
                        closed: true,
                        points: [
                            {x: left, y: -0.1},
                            {x: right, y: -0.1},
                            {x: right, y: -3},
                            {x: left, y: -3},
                        ],
                    },
                    weight(A, ma),
                    weight(B, mb),
                    line(center, {x: center.x, y: -3.8}, 'change', {dashed: true, arrow: true}),
                    {kind: 'dot', at: center, tone: 'change'},
                ],
                facts: [
                    {
                        name: text.center,
                        count: `(${wrap(A.x)} · ${ma} + ${wrap(B.x)} · ${mb}) / ${ma + mb}`,
                        value: show(center.x),
                        tone: 'change',
                    },
                    {name: text.support, value: text.fromTo(show(left), show(right)), tone: 'done'},
                    {name: text.verdict, value: falls ?? text.stands, tone: falls ? 'active' : 'done'},
                ],
            };
        },
    },
    throw: {
        title: text.throw,
        points: [{name: 'v', at: {x: -3.5, y: 1}}],
        sliders: [slider('g', text.gravity, [1, 12, 1], 3)],
        draw: ({v}, {g}) => {
            const start = {x: -6.5, y: -3};
            const speed = subtract(v, start);
            const flight = Math.max(0, (2 * speed.y) / g);
            const place = (t: number) => ({x: start.x + speed.x * t, y: start.y + speed.y * t - (g * t * t) / 2});
            const samples = Array.from({length: 41}, (_, i) => place((flight * i) / 40));
            const top = place(flight / 2);
            return {
                shapes: [
                    line({x: -7, y: -3}, {x: 7, y: -3}, 'plain'),
                    arrow(start, v, 'active'),
                    {kind: 'path', tone: 'change', points: samples},
                    line({x: top.x, y: -3}, top, 'muted', {dashed: true}),
                    {kind: 'dot', at: place(flight), tone: 'done'},
                ],
                facts: [
                    {name: text.speed, value: pair(speed), tone: 'active'},
                    {name: text.height, count: 'vy² / (2 · g)', value: show(top.y - start.y), tone: 'change'},
                    {name: text.time, count: '2 · vy / g', value: show(flight)},
                    {name: text.range, count: `vx · ${show(flight)}`, value: show(speed.x * flight), tone: 'done'},
                ],
            };
        },
    },
    bezier: {
        title: text.bezier,
        points: [
            {name: 'A', at: {x: -5, y: -2}},
            {name: 'B', at: {x: -1, y: 4}},
            {name: 'C', at: {x: 5, y: -1}},
        ],
        sliders: [slider('t', 't', [0, 1, 0.05], 0.4)],
        draw: ({A, B, C}, {t}) => {
            const [p, q] = [lerp(A, B, t), lerp(B, C, t)];
            const at = lerp(p, q, t);
            const samples = Array.from({length: 41}, (_, i) => i / 40);
            return {
                shapes: [
                    line(A, B, 'muted', {dashed: true}),
                    line(B, C, 'muted', {dashed: true}),
                    {kind: 'path', tone: 'done', points: samples.map(s => lerp(lerp(A, B, s), lerp(B, C, s), s))},
                    line(p, q, 'change'),
                    {kind: 'dot', at: p, tone: 'change'},
                    {kind: 'dot', at: q, tone: 'change'},
                    {kind: 'dot', at, tone: 'active'},
                ],
                facts: [
                    {name: 'p', count: 'Lerp(A, B, t)', value: pair(p), tone: 'change'},
                    {name: 'q', count: 'Lerp(B, C, t)', value: pair(q), tone: 'change'},
                    {name: text.onCurve, count: 'Lerp(p, q, t)', value: pair(at), tone: 'active'},
                ],
            };
        },
    },
    grid: {
        title: text.grid,
        points: [{name: text.hero, at: {x: 1.5, y: -0.5}}],
        sliders: [slider('size', text.cell, [0.5, 3, 0.5], 2)],
        draw: (points, {size}) => {
            const [hero] = Object.values(points);
            const cell = {x: Math.floor(hero.x / size), y: Math.floor(hero.y / size)};
            const middle = {x: (cell.x + 0.5) * size, y: (cell.y + 0.5) * size};
            const lines: Shape[] = [];
            for (let at = -Math.floor(view.x / size) * size; at <= view.x; at += size)
                lines.push(line({x: at, y: -view.y}, {x: at, y: view.y}, 'muted'));
            for (let at = -Math.floor(view.y / size) * size; at <= view.y; at += size)
                lines.push(line({x: -view.x, y: at}, {x: view.x, y: at}, 'muted'));
            return {
                shapes: [
                    ...lines,
                    {kind: 'box', center: middle, half: {x: size / 2, y: size / 2}, tone: 'active', filled: true},
                ],
                facts: [
                    {
                        name: text.column,
                        count: `Floor(${show(hero.x)} / ${show(size)})`,
                        value: show(cell.x),
                        tone: 'active',
                    },
                    {
                        name: text.row,
                        count: `Floor(${show(hero.y)} / ${show(size)})`,
                        value: show(cell.y),
                        tone: 'active',
                    },
                    {name: text.middle, value: pair(middle)},
                ],
            };
        },
    },
    transform: {
        title: text.transform,
        points: [{name: text.position, at: {x: 2, y: 1}}],
        sliders: [
            slider('angle', text.angle, [-180, 180, 15], 45, '°'),
            slider('scale', text.scale, [0.5, 2, 0.25], 1.5),
        ],
        draw: (points, {angle, scale: by}) => {
            const [position] = Object.values(points);
            const {x: cos, y: sin} = direction(angle);
            const ship = [
                {x: 1.5, y: 0},
                {x: -1, y: 1},
                {x: -0.5, y: 0},
                {x: -1, y: -1},
            ];
            const move = (p: Point) =>
                add(position, {x: (p.x * cos - p.y * sin) * by, y: (p.x * sin + p.y * cos) * by});
            const nose = move(ship[0]);
            return {
                shapes: [
                    {kind: 'path', points: ship, tone: 'muted', dashed: true, closed: true},
                    {kind: 'path', points: ship.map(move), tone: 'active', closed: true},
                    arrow(position, move({x: 1, y: 0}), 'change'),
                    arrow(position, move({x: 0, y: 1}), 'done'),
                    {kind: 'dot', at: nose, tone: 'active'},
                ],
                facts: [
                    {name: text.ownX, value: pair(subtract(move({x: 1, y: 0}), position)), tone: 'change'},
                    {name: text.ownY, value: pair(subtract(move({x: 0, y: 1}), position)), tone: 'done'},
                    {name: text.nose, count: '(1.5; 0) →', value: pair(nose), tone: 'active'},
                ],
            };
        },
    },
};

export interface PlanePicture {
    plane: Plane;
    points: Points;
    values: Values;
    caption: string;
}

/** Keeps a point on the grid: half a square is the smallest step. */
export function snap({x, y}: Point, axis = false): Point {
    const fit = (value: number, limit: number) => Math.max(-limit, Math.min(limit, Math.round(value * 2) / 2)) || 0;
    return {x: fit(x, view.x - 0.5), y: axis ? 0 : fit(y, view.y - 0.5)};
}

/** `name: x, y` or `slider: value` lines and a `> caption`; null when a name is unknown or a value is off the grid. */
export function parsePlane(name: string, source: string): PlanePicture | null {
    if (!Object.hasOwn(planes, name)) return null;
    const plane = planes[name];
    const points = Object.fromEntries(plane.points.map(point => [point.name, point.at]));
    const values = Object.fromEntries((plane.sliders ?? []).map(item => [item.name, item.value]));
    const lines = source.split(/\r?\n/).filter(line => line.trim());
    const caption = /^> (.+)$/.exec(lines.pop() ?? '')?.[1];
    if (!caption) return null;
    for (const line of lines) {
        const match = /^([^:]+): (-?[\d.]+)(?:, (-?[\d.]+))?$/.exec(line.trim());
        if (!match) return null;
        const handle = plane.points.find(point => point.name === match[1]);
        const wanted = plane.sliders?.find(item => item.name === match[1]);
        const [first, second] = [Number(match[2]), Number(match[3] ?? 0)];
        if (handle) {
            const at = snap({x: first, y: second}, handle.axis);
            if (at.x !== first || at.y !== second) return null;
            points[handle.name] = at;
        } else if (wanted && match[3] === undefined && first >= wanted.min && first <= wanted.max) {
            values[wanted.name] = first;
        } else return null;
    }
    return {plane, points, values, caption};
}
