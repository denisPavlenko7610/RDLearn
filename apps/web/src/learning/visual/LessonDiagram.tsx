import {useEffect, useId, useMemo, useRef, type CSSProperties} from 'react';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {boxMetrics, getHeadline, layoutDiagram, type Box, type Diagram, type Path} from './diagram.ts';
import {StepControls} from './StepControls';
import {useStepper} from './useStepper.ts';
import './visual.css';

function BoxView({box, active, dim}: {box: Box; active: boolean; dim: boolean}) {
    const {node, x, y, width, height} = box;
    const {padding, role, name, about, member, divider} = boxMetrics;
    const headline = getHeadline(node);
    const middle = x + width / 2;
    const nameY = y + padding - 8 + (headline ? role : 0) + name;
    const dividerY = nameY + (node.about ? about : 0) + divider;
    return (
        <g className="diagram-box" data-kind={node.kind} data-state={active ? 'active' : dim ? 'dim' : undefined}>
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                rx={node.kind === 'actor' || node.kind === 'step' ? height / 2.6 : 9}
            />
            {headline && (
                <text className="diagram-role" x={middle} y={nameY - name}>
                    {headline}
                </text>
            )}
            <text className="diagram-name" x={middle} y={nameY}>
                {node.name}
            </text>
            {node.about && (
                <text className="diagram-about" x={middle} y={nameY + about}>
                    {node.about}
                </text>
            )}
            {node.members.length > 0 && (
                <>
                    <path className="diagram-divider" d={`M${x} ${dividerY + 1}h${width}`} />
                    {node.members.map((text, index) => (
                        <text key={text} className="diagram-member" x={x + padding} y={dividerY + member * (index + 1)}>
                            {text}
                        </text>
                    ))}
                </>
            )}
        </g>
    );
}

function PathView({
    path,
    id,
    active,
    dim,
    reverse,
}: {
    path: Path;
    id: string;
    active: boolean;
    dim: boolean;
    reverse: boolean;
}) {
    const {edge, d, label} = path;
    return (
        <g className="diagram-edge" data-kind={edge.kind} data-state={active ? 'active' : dim ? 'dim' : undefined}>
            <path d={d} markerEnd={`url(#${id}-${edge.kind === 'is' ? 'is' : 'arrow'}${active ? '-active' : ''})`} />
            {label && (
                <text x={label.x} y={label.y} style={{textAnchor: label.anchor}}>
                    {edge.label}
                </text>
            )}
            {active && (
                <circle
                    className="diagram-signal"
                    data-reverse={reverse || undefined}
                    r={5}
                    style={{offsetPath: `path("${d}")`} as CSSProperties}
                />
            )}
        </g>
    );
}

/** Boxes and arrows of one example; the steps show who calls whom. */
export function LessonDiagram({diagram}: {diagram: Diagram}) {
    const id = useId();
    const layout = useMemo(() => layoutDiagram(diagram), [diagram]);
    // The first position shows the whole picture, before any call.
    const stepper = useStepper(diagram.steps.length + 1);
    const step = stepper.index > 0 ? diagram.steps[stepper.index - 1] : undefined;
    const text = messages.lesson.visual;

    // On a phone the picture is wider than the screen, so it follows the call.
    const scroll = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const view = scroll.current;
        if (!view || !step || view.scrollWidth <= view.clientWidth) return;
        const active = layout.boxes.filter(box => step.nodes.includes(box.node.name));
        const start = Math.min(...active.map(box => box.x));
        const end = Math.max(...active.map(box => box.x + box.width));
        const middle = ((start + end) / 2 - layout.left) / layout.width;
        const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        view.scrollTo({left: middle * view.scrollWidth - view.clientWidth / 2, behavior});
    }, [step, layout]);

    return (
        <figure className="lesson-step visual diagram">
            <p className="lesson-step-label">{text.diagram}</p>
            <div className="diagram-scroll" ref={scroll}>
                <svg
                    viewBox={`${layout.left} 0 ${layout.width} ${layout.height}`}
                    style={{'--width': `${layout.width}px`} as CSSProperties}
                    role="img"
                    aria-label={diagram.edges
                        .map(edge => text.edge[edge.kind](edge.from, edge.to, edge.label))
                        .join('. ')}
                >
                    <defs>
                        {['', '-active'].map(state => (
                            <g key={state} className={`diagram-markers${state}`}>
                                <marker
                                    id={`${id}-arrow${state}`}
                                    viewBox="0 0 10 10"
                                    refX="9"
                                    refY="5"
                                    markerWidth="9"
                                    markerHeight="9"
                                    markerUnits="userSpaceOnUse"
                                    orient="auto"
                                >
                                    <path d="M0 0 10 5 0 10Z" />
                                </marker>
                                <marker
                                    id={`${id}-is${state}`}
                                    viewBox="0 0 12 12"
                                    refX="11"
                                    refY="6"
                                    markerWidth="13"
                                    markerHeight="13"
                                    markerUnits="userSpaceOnUse"
                                    orient="auto"
                                >
                                    <path className="diagram-hollow" d="M1 1 11 6 1 11Z" />
                                </marker>
                            </g>
                        ))}
                    </defs>
                    {layout.paths.map((path, index) => (
                        <PathView
                            key={index}
                            path={path}
                            id={id}
                            active={step?.edge === index}
                            dim={step !== undefined && step.edge !== index}
                            reverse={Boolean(step?.reverse)}
                        />
                    ))}
                    {layout.boxes.map(box => (
                        <BoxView
                            key={box.node.name}
                            box={box}
                            active={Boolean(step?.nodes.includes(box.node.name))}
                            dim={step !== undefined && !step.nodes.includes(box.node.name)}
                        />
                    ))}
                </svg>
            </div>
            {diagram.steps.length > 0 && (
                <>
                    <p className="visual-note" aria-live={stepper.playing ? 'off' : 'polite'}>
                        <InlineText>{step?.note ?? text.diagramStart}</InlineText>
                    </p>
                    <StepControls stepper={stepper} />
                </>
            )}
            <figcaption>
                <InlineText>{diagram.caption}</InlineText>
            </figcaption>
        </figure>
    );
}
