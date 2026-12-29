import type {CSSProperties} from 'react';
import type {Item, Row} from './frames.ts';
import {stackMarks} from './marks.ts';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const tone = (item: Item) => item.tone ?? 'plain';

function Marks({marks, levels}: {marks: Record<string, number>; levels: number}) {
    const stacked = stackMarks(marks);
    return (
        <div className="visual-marks" style={{'--levels': levels} as Vars}>
            {[...new Set(stacked.map(({at}) => at))].map(at => (
                <i key={at} aria-hidden="true" style={{'--at': at} as Vars}>
                    ▲
                </i>
            ))}
            {stacked.map(({name, at, level}) => (
                <span key={name} style={{'--at': at, '--level': level} as Vars}>
                    {name}
                </span>
            ))}
        </div>
    );
}

function Cells({row, levels}: {row: Extract<Row, {kind: 'cells'}>; levels: number}) {
    const highest = Math.max(1, ...row.items.map(item => Number(item.text) || 0));
    return (
        <div className="visual-array" style={{'--slots': row.slots} as Vars}>
            <div className={row.bars ? 'visual-cells visual-bars' : 'visual-cells'}>
                {!row.bars &&
                    Array.from({length: row.slots}, (_, index) => (
                        <span className="visual-slot" key={`slot-${index}`} style={{'--at': index} as Vars} />
                    ))}
                {row.span && (
                    <span
                        className="visual-span"
                        style={{'--at': row.span[0], '--size': row.span[1] - row.span[0] + 1} as Vars}
                    />
                )}
                {row.items.map(item => (
                    <span
                        key={item.id}
                        className="visual-cell"
                        data-tone={tone(item)}
                        style={{'--at': item.at, '--height': (Number(item.text) || 0) / highest} as Vars}
                    >
                        <b>{item.text}</b>
                    </span>
                ))}
            </div>
            <div className="visual-indexes" aria-hidden="true">
                {Array.from({length: row.slots}, (_, index) => (
                    <span key={index} style={{'--at': index} as Vars}>
                        {index}
                    </span>
                ))}
            </div>
            {levels > 0 && <Marks marks={row.marks ?? {}} levels={levels} />}
        </div>
    );
}

function Links({row}: {row: Extract<Row, {kind: 'links'}>}) {
    const n = row.items.length;
    const x = (index: number) => index * 72 + 30;
    const width = n * 72 + (row.loop === undefined ? 40 : 0);
    const last = x(n - 1);
    const looped = row.loop !== undefined;
    return (
        <svg
            className="visual-links"
            viewBox={looped ? `0 -24 ${width} 132` : `0 0 ${width} 108`}
            style={{'--width': `${width}px`} as Vars}
            aria-hidden="true"
        >
            <defs>
                <marker
                    id="visual-link-head"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="8"
                    markerHeight="8"
                    orient="auto-start-reverse"
                >
                    <path d="M0 0 8 4 0 8Z" />
                </marker>
            </defs>
            {row.arrows.map((arrow, index) => (
                <g key={index} className="visual-link" data-arrow={arrow}>
                    {arrow === 'next' && (
                        <path d={`M${x(index) + 22} 34H${x(index + 1) - 23}`} markerEnd="url(#visual-link-head)" />
                    )}
                    {arrow === 'back' && (
                        <path d={`M${x(index + 1) - 22} 34H${x(index) + 23}`} markerEnd="url(#visual-link-head)" />
                    )}
                </g>
            ))}
            {row.loop !== undefined && (
                <path
                    className="visual-link-loop"
                    d={
                        row.loop === n - 1
                            ? `M${last + 14} 50C${last + 34} 84 ${last - 34} 84 ${last - 12} 52`
                            : `M${last} 54C${last} 104 ${x(row.loop)} 104 ${x(row.loop)} 57`
                    }
                    markerEnd="url(#visual-link-head)"
                />
            )}
            {row.loop === undefined && row.arrows.every(arrow => arrow === 'next') && (
                <>
                    <path d={`M${last + 22} 34H${last + 36}`} markerEnd="url(#visual-link-head)" />
                    <text x={last + 52} y={38} className="visual-link-null">
                        null
                    </text>
                </>
            )}
            {row.items.map((item, index) => (
                <g key={item.id} className="visual-node" data-tone={tone(item)}>
                    <circle cx={x(index)} cy={34} r={21} />
                    <text x={x(index)} y={39}>
                        {item.text}
                    </text>
                </g>
            ))}
            {stackMarks(row.marks ?? {}, true).map(({name, at, level}) => (
                <text
                    key={name}
                    className="visual-link-mark"
                    style={{transform: `translate(${x(at)}px, ${looped ? 6 - level * 16 : 74 + level * 16}px)`}}
                >
                    {name}
                </text>
            ))}
        </svg>
    );
}

function Tree({row}: {row: Extract<Row, {kind: 'tree'}>}) {
    const levels = Math.floor(Math.log2(Math.max(...row.items.map(item => item.at)) + 1)) + 1;
    const width = Math.max(240, 2 ** (levels - 1) * 52);
    const place = (at: number) => {
        const level = Math.floor(Math.log2(at + 1));
        return {x: ((at + 1 - 2 ** level + 0.5) * width) / 2 ** level, y: 24 + level * 56};
    };
    const taken = new Set(row.items.map(item => item.at));
    return (
        <svg
            className="visual-tree"
            viewBox={`0 0 ${width} ${levels * 56 - 8}`}
            style={{'--width': `${width}px`} as Vars}
            aria-hidden="true"
        >
            {row.items
                .filter(item => item.at > 0 && taken.has((item.at - 1) >> 1))
                .map(({at}) => {
                    const [from, to] = [place((at - 1) >> 1), place(at)];
                    return <line key={at} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
                })}
            {row.items.map(item => {
                const {x, y} = place(item.at);
                return (
                    <g
                        key={item.id}
                        className="visual-node"
                        data-tone={tone(item)}
                        style={{transform: `translate(${x}px, ${y}px)`}}
                    >
                        <circle r={20} />
                        <text y={5}>{item.text}</text>
                    </g>
                );
            })}
        </svg>
    );
}

function Groups({row}: {row: Extract<Row, {kind: 'groups'}>}) {
    if (row.groups.length === 0) return <p className="visual-empty">∅</p>;
    return (
        <div className="visual-groups">
            {row.groups.map(group => (
                <div key={group.label} data-tone={group.tone ?? 'plain'}>
                    <span className="visual-group-label">{group.label}</span>
                    {group.items.map(item => (
                        <span key={item.id} className="visual-chip" data-tone={tone(item)}>
                            {item.text}
                        </span>
                    ))}
                </div>
            ))}
        </div>
    );
}

function Grid({row}: {row: Extract<Row, {kind: 'grid'}>}) {
    return (
        <div className="visual-grid" style={{'--columns': row.rows[0]?.length ?? 1} as Vars}>
            {row.rows.flat().map((item, index) => (
                <span key={index} data-tone={tone(item)}>
                    {item.text}
                </span>
            ))}
        </div>
    );
}

function RowView({row, levels}: {row: Row; levels: number}) {
    switch (row.kind) {
        case 'cells':
            return <Cells row={row} levels={levels} />;
        case 'links':
            return <Links row={row} />;
        case 'tree':
            return <Tree row={row} />;
        case 'groups':
            return <Groups row={row} />;
        case 'grid':
            return <Grid row={row} />;
    }
}

/** `levels` keeps room for the marks of all steps, so the picture does not jump. The picture itself is decorative for a screen reader: the note under it tells what happens. */
export function Scene({rows, levels}: {rows: Row[]; levels: Readonly<Record<string, number>>}) {
    return (
        <div className="visual-scene">
            {rows.map((row, index) => (
                <div className="visual-row" data-kind={row.kind} key={row.title ?? index}>
                    {row.title && <p className="visual-title">{row.title}</p>}
                    <RowView row={row} levels={levels[row.title ?? ''] ?? 0} />
                </div>
            ))}
        </div>
    );
}
