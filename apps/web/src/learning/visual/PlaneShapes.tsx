import type {Point, Shape} from './planes.ts';

const toPath = (points: Point[], closed?: boolean) =>
    points.map(({x, y}, i) => `${i ? 'L' : 'M'}${x} ${-y}`).join('') + (closed ? 'Z' : '');

/** The head of an arrow: a small triangle at its end. */
function toHead(from: Point, to: Point) {
    const size = Math.hypot(to.x - from.x, to.y - from.y);
    if (!size) return '';
    const [x, y] = [(to.x - from.x) / size, (to.y - from.y) / size];
    const back = {x: to.x - x * 0.35, y: to.y - y * 0.35};
    return toPath(
        [to, {x: back.x - y * 0.17, y: back.y + x * 0.17}, {x: back.x + y * 0.17, y: back.y - x * 0.17}],
        true,
    );
}

/** Browsers do not draw letters half a unit high, so the text is made larger and scaled back. */
export function Label({at, end, children}: {at: Point; end?: boolean; children: string}) {
    return (
        <text transform={`translate(${at.x} ${-at.y}) scale(0.025)`} textAnchor={end ? 'end' : 'start'}>
            {children}
        </text>
    );
}

/** An arrow that ends in a point of the learner stops at its edge. */
function toTip(from: Point, to: Point, handles: Point[]): Point {
    const size = Math.hypot(to.x - from.x, to.y - from.y);
    if (size < 0.5 || !handles.some(({x, y}) => x === to.x && y === to.y)) return to;
    return {x: to.x - ((to.x - from.x) / size) * 0.24, y: to.y - ((to.y - from.y) / size) * 0.24};
}

export function Drawn({shape, handles = []}: {shape: Shape; handles?: Point[]}) {
    const className = `plane-${shape.kind}`;
    switch (shape.kind) {
        case 'line': {
            const {from, to, tone, dashed, arrow, label} = shape;
            const middle = {x: (from.x + to.x) / 2, y: (from.y + to.y) / 2};
            return (
                <g className={className} data-tone={tone} data-dashed={dashed}>
                    <line x1={from.x} y1={-from.y} x2={to.x} y2={-to.y} />
                    {arrow && <path className="plane-head" d={toHead(from, toTip(from, to, handles))} />}
                    {label && <Label at={{x: middle.x + 0.15, y: middle.y + 0.15}}>{label}</Label>}
                </g>
            );
        }
        case 'circle':
            return (
                <circle
                    className={className}
                    data-tone={shape.tone}
                    data-filled={shape.filled}
                    cx={shape.center.x}
                    cy={-shape.center.y}
                    r={shape.radius}
                />
            );
        case 'box': {
            const {center, half, tone, filled} = shape;
            return (
                <rect
                    className={className}
                    data-tone={tone}
                    data-filled={filled}
                    x={center.x - half.x}
                    y={-center.y - half.y}
                    width={half.x * 2}
                    height={half.y * 2}
                />
            );
        }
        case 'path':
            return (
                <path
                    className={className}
                    data-tone={shape.tone}
                    data-dashed={shape.dashed}
                    data-filled={shape.closed}
                    d={toPath(shape.points, shape.closed)}
                />
            );
        case 'dot':
            return <circle className={className} data-tone={shape.tone} cx={shape.at.x} cy={-shape.at.y} r={0.16} />;
    }
}
