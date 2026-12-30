// Moving pictures of game physics: a small simulation runs in advance, and the learner plays it with other numbers.
import {messages} from '../../locales/index.ts';
import {show, type Fact, type Point, type Shape, type Tone} from './planes.ts';

export interface MotionSlider {
    name: string;
    label: string;
    /** `[0, 1, 1]` is a switch. */
    range: [min: number, max: number, step: number];
    value: number;
    unit?: string;
}

type Values = Record<string, number>;

export interface Frame {
    shapes: Shape[];
    facts: Fact[];
}

export interface Motion {
    title: string;
    sliders: MotionSlider[];
    /** Frames of the whole run, `framesPerSecond` for every second. */
    run(values: Values): Frame[];
}

export interface MotionPicture {
    motion: Motion;
    values: Values;
    caption: string;
}

export const framesPerSecond = 50;
const dt = 1 / framesPerSecond;
/** Between two frames the forces are counted several times, so that springs and bounces stay honest. */
const substeps = 10;
const gravity = 9.8;
const text = messages.lesson.visual.motions;

const line = (
    from: Point,
    to: Point,
    tone: Tone,
    more: {arrow?: boolean; dashed?: boolean; label?: string} = {},
): Shape => ({
    kind: 'line',
    from,
    to,
    tone,
    ...more,
});
const ball = (center: Point, radius: number, tone: Tone): Shape => ({
    kind: 'circle',
    center,
    radius,
    tone,
    filled: true,
});
const box = (center: Point, half: Point, tone: Tone): Shape => ({kind: 'box', center, half, tone, filled: true});
const path = (points: Point[], tone: Tone, dashed = false): Shape => ({kind: 'path', points, tone, dashed});
const floor = (y: number) => line({x: -7, y}, {x: 7, y}, 'plain');
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Runs `seconds` of a simulation. `advance` changes the state by a short time, `draw` shows it after every frame. */
function simulate<State>(
    seconds: number,
    state: State,
    advance: (state: State, step: number, time: number) => void,
    draw: (state: State, time: number) => Frame,
): Frame[] {
    const frames = [draw(state, 0)];
    for (let frame = 1; frame <= seconds * framesPerSecond; frame++) {
        for (let part = 0; part < substeps; part++) advance(state, dt / substeps, (frame - 1 + part / substeps) * dt);
        frames.push(draw(state, frame * dt));
    }
    return frames;
}

/** Drawn bodies are larger when they are heavier. */
const sizeOf = (mass: number) => 0.35 + Math.sqrt(mass) * 0.2;

export const motions: Readonly<Record<string, Motion>> = {
    fall: {
        title: text.fall,
        sliders: [
            {name: 'g', label: text.gravity, range: [1, 20, 0.2], value: gravity},
            {name: 'air', label: text.air, range: [0, 1, 0.05], value: 0.2},
        ],
        run({g, air}) {
            const ground = -3.6;
            const start = {time: 0, balls: [0, air].map(drag => ({drag, y: 3.8, speed: 0, landed: 0}))};
            return simulate(
                4,
                start,
                ({balls}, step, time) => {
                    for (const one of balls) {
                        if (one.landed) continue;
                        one.speed += (g - one.drag * one.speed * one.speed) * step;
                        one.y -= one.speed * step;
                        if (one.y <= ground) Object.assign(one, {y: ground, landed: time + step});
                    }
                },
                ({balls}) => ({
                    shapes: [
                        floor(-4),
                        ...balls.flatMap(({y, speed, landed}, index) => {
                            const at = {x: index ? 2.5 : -2.5, y};
                            const tone: Tone = index ? 'active' : 'change';
                            const arrow = line(at, {x: at.x, y: Math.max(-4.4, y - speed * 0.18)}, tone, {arrow: true});
                            return [ball(at, 0.4, tone), ...(landed || !speed ? [] : [arrow])];
                        }),
                    ],
                    facts: balls.map(({speed, landed}, index) => ({
                        name: index ? text.inAir : text.noAir,
                        count: landed ? text.landed(show(landed)) : '',
                        value: text.speed(show(speed)),
                        tone: index ? 'active' : 'change',
                    })),
                }),
            );
        },
    },
    push: {
        title: text.push,
        sliders: [
            {name: 'force', label: text.force, range: [1, 12, 1], value: 4, unit: text.newton},
            {name: 'mass', label: text.mass, range: [1, 8, 1], value: 4, unit: text.kilogram},
        ],
        run({force, mass}) {
            const carts = [1, mass].map(weight => ({weight, x: -6, speed: 0}));
            return simulate(
                4,
                carts,
                (all, step) => {
                    for (const cart of all) {
                        if (cart.x >= 6) continue;
                        cart.speed += (force / cart.weight) * step;
                        cart.x = Math.min(6, cart.x + cart.speed * step);
                    }
                },
                all => ({
                    shapes: all.flatMap(({weight, x}, index) => {
                        const size = sizeOf(weight);
                        const ground = index ? -3 : 0.5;
                        const at = {x, y: ground + size};
                        const tone: Tone = index ? 'active' : 'change';
                        return [
                            floor(ground),
                            box(at, {x: size, y: size}, tone),
                            line({x: x + size, y: at.y}, {x: Math.min(6.9, x + size + force * 0.2), y: at.y}, 'done', {
                                arrow: true,
                            }),
                        ];
                    }),
                    facts: all.map(({weight, speed}, index) => ({
                        name: `${weight}${text.kilogram}`,
                        count: `a = ${show(force)} / ${show(weight)} = ${show(force / weight)} →`,
                        value: text.speed(show(speed)),
                        tone: index ? 'active' : 'change',
                    })),
                }),
            );
        },
    },
    slide: {
        title: text.slide,
        sliders: [
            {name: 'speed', label: text.startSpeed, range: [1, 12, 1], value: 6, unit: text.meterSecond},
            {name: 'grip', label: text.grip, range: [0.05, 1, 0.05], value: 0.3},
        ],
        run({speed, grip}) {
            const way = (speed * speed) / (2 * grip * gravity);
            const scale = Math.min(1, 11 / way);
            return simulate(
                Math.min(6, Math.max(1, speed / (grip * gravity) + 0.5)),
                {x: 0, speed},
                (body, step) => {
                    const slower = Math.max(0, body.speed - grip * gravity * step);
                    body.x += ((body.speed + slower) / 2) * step;
                    body.speed = slower;
                },
                ({x, speed: now}) => ({
                    shapes: [
                        floor(-2),
                        line({x: -5, y: -2.4}, {x: -5 + way * scale, y: -2.4}, 'muted', {dashed: true}),
                        box({x: -5 + x * scale, y: -1.4}, {x: 0.6, y: 0.6}, 'active'),
                        ...(now > 0
                            ? [
                                  line(
                                      {x: -5 + x * scale - 0.6, y: -1.8},
                                      {x: -5 + x * scale - 1 - grip * 0.8, y: -1.8},
                                      'change',
                                      {
                                          arrow: true,
                                      },
                                  ),
                              ]
                            : []),
                    ],
                    facts: [
                        {name: text.now, value: text.speed(show(now)), tone: 'active'},
                        {name: text.passed, value: show(x) + text.meter},
                        {name: text.stopWay, count: 'v² / (2 · μ · g)', value: show(way) + text.meter, tone: 'done'},
                    ],
                }),
            );
        },
    },
    slope: {
        title: text.slope,
        sliders: [
            {name: 'angle', label: text.angle, range: [0, 60, 1], value: 25, unit: '°'},
            {name: 'grip', label: text.grip, range: [0, 1, 0.05], value: 0.3},
        ],
        run({angle, grip}) {
            const turn = radians(angle);
            const pull = gravity * Math.sin(turn);
            const hold = grip * gravity * Math.cos(turn);
            const along = {x: Math.cos(turn), y: Math.sin(turn)};
            const foot = {x: -4.5, y: -4};
            const long = Math.min(11, 8 / Math.max(0.2, along.y));
            const at = (way: number, up = 0) => ({
                x: foot.x + along.x * way - along.y * up,
                y: foot.y + along.y * way + along.x * up,
            });
            return simulate(
                4,
                {way: long * 0.8, speed: 0},
                (body, step) => {
                    if (pull <= hold || body.way <= 0.6) return;
                    body.speed += (pull - hold) * step;
                    body.way = Math.max(0.6, body.way - body.speed * step);
                },
                ({way, speed}) => {
                    const corners = [at(way - 0.6), at(way + 0.6), at(way + 0.6, 1), at(way - 0.6, 1)];
                    const middle = at(way, 0.5);
                    return {
                        shapes: [
                            {
                                kind: 'path',
                                points: [foot, at(long), {x: at(long).x, y: -4}],
                                tone: 'muted',
                                closed: true,
                            },
                            {kind: 'path', points: corners, tone: 'active', closed: true},
                            line(
                                middle,
                                {x: middle.x - along.x * pull * 0.2, y: middle.y - along.y * pull * 0.2},
                                'change',
                                {
                                    arrow: true,
                                },
                            ),
                        ],
                        facts: [
                            {name: text.pulls, count: 'g · sin', value: show(pull), tone: 'change'},
                            {name: text.holds, count: 'μ · g · cos', value: show(hold), tone: 'done'},
                            {
                                name: text.result,
                                value: pull > hold ? text.slides(show(speed)) : text.stands,
                                tone: 'active',
                            },
                        ],
                    };
                },
            );
        },
    },
    bounce: {
        title: text.bounce,
        sliders: [{name: 'e', label: text.restitution, range: [0, 1, 0.05], value: 0.7}],
        run({e}) {
            const ground = -4;
            const radius = 0.35;
            const trail: Point[] = [];
            return simulate(
                6,
                {x: -6, y: 3.5, speed: 0, hits: 0, energy: 1},
                (body, step) => {
                    body.speed -= gravity * step;
                    body.y += body.speed * step;
                    body.x += 2 * step;
                    if (body.y > ground + radius || body.speed > 0) return;
                    body.y = ground + radius;
                    if (Math.abs(body.speed) < 0.3) {
                        body.speed = 0;
                        return;
                    }
                    body.speed *= -e;
                    body.energy *= e * e;
                    body.hits++;
                },
                ({x, y, hits, energy}) => {
                    trail.push({x, y});
                    return {
                        shapes: [floor(ground), path([...trail], 'change', true), ball({x, y}, radius, 'active')],
                        facts: [
                            {name: text.hits, value: String(hits)},
                            {
                                name: text.energyLeft,
                                count: 'e² · e² …',
                                value: `${show(energy * 100)}%`,
                                tone: 'change',
                            },
                            {name: text.height, value: show(y - ground - radius) + text.meter, tone: 'active'},
                        ],
                    };
                },
            );
        },
    },
    crash: {
        title: text.crash,
        sliders: [
            {name: 'left', label: text.leftMass, range: [1, 8, 1], value: 4, unit: text.kilogram},
            {name: 'right', label: text.rightMass, range: [1, 8, 1], value: 2, unit: text.kilogram},
            {name: 'speed', label: text.leftSpeed, range: [1, 6, 1], value: 3, unit: text.meterSecond},
            {name: 'e', label: text.restitution, range: [0, 1, 0.1], value: 0.5},
        ],
        run({left, right, speed, e}) {
            const [a, b] = [sizeOf(left), sizeOf(right)];
            const state = {xa: -5.5, xb: 1, va: speed, vb: 0, met: false};
            const energy = (left * speed * speed) / 2;
            return simulate(
                4,
                state,
                (body, step) => {
                    body.xa += body.va * step;
                    body.xb += body.vb * step;
                    if (body.met || body.xa + a < body.xb - b) return;
                    const push = ((1 + e) * (body.va - body.vb)) / (1 / left + 1 / right);
                    body.va -= push / left;
                    body.vb += push / right;
                    body.met = true;
                },
                ({xa, xb, va, vb}) => ({
                    shapes: [
                        floor(-2),
                        box({x: xa, y: a - 2}, {x: a, y: a}, 'change'),
                        box({x: xb, y: b - 2}, {x: b, y: b}, 'active'),
                    ],
                    facts: [
                        {name: text.left, value: text.speed(show(va)), tone: 'change'},
                        {name: text.right, value: text.speed(show(vb)), tone: 'active'},
                        {
                            name: text.momentum,
                            count: `${show(left)} · ${show(va)} + ${show(right)} · ${show(vb)}`,
                            value: show(left * va + right * vb),
                            tone: 'done',
                        },
                        {
                            name: text.energyLeft,
                            value: `${show((((left * va * va) / 2 + (right * vb * vb) / 2) / energy) * 100)}%`,
                        },
                    ],
                }),
            );
        },
    },
    spring: {
        title: text.spring,
        sliders: [
            {name: 'k', label: text.stiffness, range: [2, 60, 2], value: 20},
            {name: 'c', label: text.damping, range: [0, 20, 0.5], value: 1},
        ],
        run({k, c}) {
            const wall = -6;
            const graph: Point[] = [];
            const calm = 2 * Math.sqrt(k);
            return simulate(
                5,
                {x: 3, speed: 0},
                (body, step) => {
                    body.speed += (-k * body.x - c * body.speed) * step;
                    body.x += body.speed * step;
                },
                ({x, speed}, time) => {
                    graph.push({x: -6.5 + time * 2.6, y: -2.5 + x * 0.5});
                    const zigzag = Array.from({length: 17}, (_, i) => ({
                        x: wall + ((x - 0.5 - wall) * i) / 16,
                        y: 2 + (i && i < 16 ? (i % 2 ? 0.35 : -0.35) : 0),
                    }));
                    return {
                        shapes: [
                            line({x: wall, y: 0.8}, {x: wall, y: 3.4}, 'plain'),
                            line({x: 0, y: 0.9}, {x: 0, y: 3.2}, 'muted', {dashed: true}),
                            path(zigzag, 'change'),
                            box({x, y: 2}, {x: 0.5, y: 0.5}, 'active'),
                            line({x: -6.5, y: -2.5}, {x: 6.5, y: -2.5}, 'muted'),
                            path([...graph], 'active'),
                        ],
                        facts: [
                            {name: text.offset, value: show(x), tone: 'active'},
                            {
                                name: text.springForce,
                                count: '−k · x − c · v',
                                value: show(-k * x - c * speed),
                                tone: 'change',
                            },
                            {
                                name: text.calm,
                                count: `2 · √${show(k)} →`,
                                value: `${show(calm)}, ${c < calm - 0.25 ? text.swings : c > calm + 0.25 ? text.crawls : text.exact}`,
                                tone: 'done',
                            },
                        ],
                    };
                },
            );
        },
    },
    pendulum: {
        title: text.pendulum,
        sliders: [
            {name: 'long', label: text.long, range: [1, 7, 0.5], value: 4, unit: text.meter},
            {name: 'angle', label: text.startAngle, range: [5, 80, 5], value: 30, unit: '°'},
        ],
        run({long, angle}) {
            const top = {x: 0, y: 4};
            const period = 2 * Math.PI * Math.sqrt(long / gravity);
            return simulate(
                6,
                {turn: radians(angle), speed: 0, last: 0},
                (body, step, time) => {
                    const before = body.speed;
                    body.speed -= (gravity / long) * Math.sin(body.turn) * step;
                    body.turn += body.speed * step;
                    if (before > 0 && body.speed <= 0) body.last ||= time;
                },
                ({turn, last}) => {
                    const at = {x: top.x + Math.sin(turn) * long, y: top.y - Math.cos(turn) * long};
                    return {
                        shapes: [
                            line({x: -1.5, y: 4}, {x: 1.5, y: 4}, 'plain'),
                            line(top, {x: 0, y: top.y - long}, 'muted', {dashed: true}),
                            line(top, at, 'change'),
                            ball(at, 0.45, 'active'),
                        ],
                        facts: [
                            {name: text.angle, value: `${show((turn * 180) / Math.PI)}°`, tone: 'active'},
                            {
                                name: text.period,
                                count: '2π · √(l / g)',
                                value: text.seconds(show(period)),
                                tone: 'done',
                            },
                            {name: text.measured, value: last ? text.seconds(show(last)) : '…', tone: 'change'},
                        ],
                    };
                },
            );
        },
    },
    door: {
        title: text.door,
        sliders: [
            {name: 'force', label: text.force, range: [1, 20, 1], value: 5, unit: text.newton},
            {name: 'arm', label: text.arm, range: [0.5, 5, 0.5], value: 1, unit: text.meter},
        ],
        run({force, arm}) {
            const hinge = {x: -5, y: -2.5};
            const long = 5;
            const mass = 10;
            const inertia = (mass * long * long) / 3;
            const open = Math.PI / 2;
            return simulate(
                6,
                {turn: 0, speed: 0},
                (body, step) => {
                    if (body.turn >= open) return;
                    body.speed += ((force * arm) / inertia) * step;
                    body.turn = Math.min(open, body.turn + body.speed * step);
                },
                ({turn}, time) => {
                    const along = {x: Math.cos(turn), y: Math.sin(turn)};
                    const end = {x: hinge.x + along.x * long, y: hinge.y + along.y * long};
                    const at = {x: hinge.x + along.x * arm, y: hinge.y + along.y * arm};
                    const reach = 0.5 + force * 0.12;
                    return {
                        shapes: [
                            line({x: -7, y: hinge.y}, hinge, 'plain'),
                            line({x: hinge.x + long, y: hinge.y}, {x: 7, y: hinge.y}, 'plain'),
                            line(hinge, end, 'active'),
                            {kind: 'dot', at: hinge, tone: 'plain'},
                            line({x: at.x + along.y * reach, y: at.y - along.x * reach}, at, 'change', {arrow: true}),
                        ],
                        facts: [
                            {
                                name: text.torque,
                                count: `${show(force)} · ${show(arm)}`,
                                value: show(force * arm),
                                tone: 'change',
                            },
                            {
                                name: text.spinUp,
                                count: text.byInertia(show(inertia)),
                                value: show((force * arm) / inertia),
                            },
                            {
                                name: text.opened,
                                value: `${show((turn * 180) / Math.PI)}°, ${text.seconds(show(time))}`,
                                tone: 'active',
                            },
                        ],
                    };
                },
            );
        },
    },
    euler: {
        title: text.euler,
        sliders: [{name: 'step', label: text.stepSize, range: [0.02, 0.3, 0.02], value: 0.1, unit: text.second}],
        run({step}) {
            const k = 6;
            const bodies = [0, 1].map(() => ({x: 2, speed: 0, energy: 1}));
            let ready = 0;
            return simulate(
                6,
                bodies,
                ([naive, neat], part) => {
                    ready += part;
                    if (ready < step - 1e-9) return;
                    ready -= step;
                    const before = naive.x;
                    naive.x = Math.max(-1e4, Math.min(1e4, naive.x + naive.speed * step));
                    naive.speed = Math.max(-1e4, Math.min(1e4, naive.speed - k * before * step));
                    neat.speed -= k * neat.x * step;
                    neat.x += neat.speed * step;
                    for (const body of bodies) body.energy = (k * body.x ** 2 + body.speed ** 2) / (k * 4);
                },
                all => ({
                    shapes: all.flatMap(({x}, index) => {
                        const y = index ? -2.2 : 2.2;
                        return [
                            line({x: -7, y}, {x: 7, y}, 'muted'),
                            line({x: 0, y: y - 1}, {x: 0, y: y + 1}, 'muted', {dashed: true}),
                            ball({x: Math.max(-6.4, Math.min(6.4, x)), y}, 0.5, index ? 'done' : 'change'),
                        ];
                    }),
                    facts: all.map(({energy}, index) => ({
                        name: index ? text.speedFirst : text.placeFirst,
                        count: `${text.energy} →`,
                        value: energy > 100 ? text.exploded : `${show(energy * 100)}%`,
                        tone: index ? 'done' : 'change',
                    })),
                }),
            );
        },
    },
    tunnel: {
        title: text.tunnel,
        sliders: [
            {name: 'speed', label: text.bulletSpeed, range: [5, 200, 5], value: 60, unit: text.meterSecond},
            {name: 'rate', label: text.checks, range: [10, 120, 10], value: 50},
            {name: 'swept', label: text.swept, range: [0, 1, 1], value: 0},
        ],
        run({speed, rate, swept}) {
            const wall = {from: 2.5, to: 2.9};
            const stride = speed / rate;
            const marks = [-6];
            let hit = false;
            while (marks[marks.length - 1] < 6.9 && !hit) {
                const from = marks[marks.length - 1];
                const to = from + stride;
                if (swept && from <= wall.from && to >= wall.from) {
                    marks.push(wall.from);
                    hit = true;
                } else {
                    marks.push(to);
                    hit = to >= wall.from && to <= wall.to;
                }
            }
            const pause = Math.max(1, Math.round(100 / marks.length));
            return Array.from({length: marks.length * pause}, (_, frame) => {
                const known = marks.slice(0, Math.floor(frame / pause) + 1);
                const x = known[known.length - 1];
                const isLast = known.length === marks.length;
                return {
                    shapes: [
                        box({x: (wall.from + wall.to) / 2, y: 0}, {x: (wall.to - wall.from) / 2, y: 3}, 'plain'),
                        ...(swept ? [line({x: -6, y: 0}, {x: Math.min(6.9, x), y: 0}, 'done')] : []),
                        ...known
                            .filter(at => at < 7)
                            .map((at): Shape => ({kind: 'dot', at: {x: at, y: 0}, tone: 'change'})),
                    ],
                    facts: [
                        {
                            name: text.stride,
                            count: `${show(speed)} / ${show(rate)}`,
                            value: show(stride) + text.meter,
                            tone: 'change',
                        },
                        {name: text.thickness, value: show(wall.to - wall.from) + text.meter},
                        {name: text.result, value: isLast ? (hit ? text.stopped : text.missed) : '…', tone: 'active'},
                    ],
                };
            });
        },
    },
    float: {
        title: text.float,
        sliders: [{name: 'density', label: text.density, range: [0.1, 1.5, 0.05], value: 0.5}],
        run({density}) {
            const half = 0.9;
            return simulate(
                6,
                {y: 2.8, speed: 0},
                (body, step) => {
                    const under = Math.min(1, Math.max(0, (half - body.y) / (2 * half)));
                    const drag = under ? 1.6 / density : 0;
                    body.speed += (-gravity + (gravity * under) / density - drag * body.speed) * step;
                    body.y += body.speed * step;
                    if (body.y < half - 4.3) Object.assign(body, {y: half - 4.3, speed: 0});
                },
                ({y}) => {
                    const under = Math.min(1, Math.max(0, (half - y) / (2 * half)));
                    const lift = under / density;
                    return {
                        shapes: [
                            {kind: 'box', center: {x: 0, y: -2.25}, half: {x: 7, y: 2.25}, tone: 'done', filled: true},
                            box({x: 0, y}, {x: half, y: half}, 'active'),
                            line({x: -0.3, y}, {x: -0.3, y: y - 1.6}, 'change', {arrow: true}),
                            ...(under
                                ? [line({x: 0.3, y}, {x: 0.3, y: y + Math.min(3, lift * 1.6)}, 'done', {arrow: true})]
                                : []),
                        ],
                        facts: [
                            {name: text.under, value: `${show(under * 100)}%`, tone: 'done'},
                            {name: text.weight, value: show(density * gravity), tone: 'change'},
                            {
                                name: text.lift,
                                count: `${show(gravity)} · ${show(under)}`,
                                value: show(gravity * under),
                                tone: 'done',
                            },
                        ],
                    };
                },
            );
        },
    },
};

/** `physics name`, then lines `slider: number` and `> caption`. */
export function parseMotion(name: string, source: string): MotionPicture | null {
    if (!Object.hasOwn(motions, name)) return null;
    const motion = motions[name];
    const values = Object.fromEntries(motion.sliders.map(({name, value}) => [name, value]));
    const lines = source.split(/\r?\n/).filter(line => line.trim());
    const caption = /^> (.+)$/.exec(lines.pop() ?? '')?.[1];
    if (!caption) return null;
    for (const line of lines) {
        const [, key, number] = /^(\w+): ([\d.]+)$/.exec(line.trim()) ?? [];
        const slider = motion.sliders.find(({name}) => name === key);
        if (!slider || Number(number) < slider.range[0] || Number(number) > slider.range[1]) return null;
        values[key] = Number(number);
    }
    return {motion, values, caption};
}
