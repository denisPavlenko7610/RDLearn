import {useId, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {Drawn, Label} from './PlaneShapes';
import {show, snap, view, type PlanePicture, type Point} from './planes.ts';
import './plane.css';

const steps: Record<string, Point> = {
    ArrowLeft: {x: -0.5, y: 0},
    ArrowRight: {x: 0.5, y: 0},
    ArrowUp: {x: 0, y: 0.5},
    ArrowDown: {x: 0, y: -0.5},
};

/** A grid with points that the learner drags; every number under it is counted again at once. */
export function LessonPlane({picture}: {picture: PlanePicture}) {
    const {plane, caption} = picture;
    const text = messages.lesson.visual;
    const id = useId();
    const svg = useRef<SVGSVGElement>(null);
    const [points, setPoints] = useState(picture.points);
    const [values, setValues] = useState(picture.values);
    const [dragged, setDragged] = useState('');
    const {shapes, facts} = plane.draw(points, values);
    const move = (name: string, to: Point) => {
        const axis = plane.points.find(point => point.name === name)?.axis;
        setPoints(known => ({...known, [name]: snap(to, axis)}));
    };

    function drag(event: PointerEvent) {
        const matrix = svg.current?.getScreenCTM();
        if (!dragged || !matrix) return;
        const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        move(dragged, {x: at.x, y: -at.y});
    }

    function press(event: KeyboardEvent, name: string) {
        const step = steps[event.key];
        if (!step) return;
        event.preventDefault();
        move(name, {x: points[name].x + step.x, y: points[name].y + step.y});
    }

    return (
        <section className="lesson-step visual plane" aria-label={text.plane(plane.title)}>
            <div className="visual-head">
                <p className="lesson-step-label">{text.plane(plane.title)}</p>
                <Button
                    onClick={() => {
                        setPoints(picture.points);
                        setValues(picture.values);
                    }}
                >
                    {text.reset}
                </Button>
            </div>
            <svg
                ref={svg}
                className="plane-view"
                viewBox={`${-view.x} ${-view.y} ${view.x * 2} ${view.y * 2}`}
                onPointerMove={drag}
                onPointerUp={() => setDragged('')}
                onPointerCancel={() => setDragged('')}
            >
                <defs>
                    <pattern id={id} width="1" height="1" patternUnits="userSpaceOnUse">
                        <path className="plane-grid" d="M0 0H1M0 0V1" />
                    </pattern>
                </defs>
                <rect x={-view.x} y={-view.y} width={view.x * 2} height={view.y * 2} fill={`url(#${id})`} />
                <path className="plane-axes" d={`M${-view.x} 0H${view.x}M0 ${-view.y}V${view.y}`} />
                {shapes.map((shape, index) => (
                    <Drawn key={index} shape={shape} handles={plane.points.map(({name}) => points[name])} />
                ))}
                {plane.points.map(({name}) => {
                    const at = points[name];
                    const isLast = at.x > view.x - 2;
                    return (
                        <g
                            key={name}
                            className="plane-handle"
                            data-dragged={dragged === name}
                            role="button"
                            tabIndex={0}
                            aria-label={text.point(name, show(at.x), show(at.y))}
                            aria-describedby={`${id}-help`}
                            onKeyDown={event => press(event, name)}
                            onPointerDown={event => {
                                event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
                                setDragged(name);
                            }}
                        >
                            <circle className="plane-touch" cx={at.x} cy={-at.y} r={0.75} />
                            <circle cx={at.x} cy={-at.y} r={0.24} />
                            <Label
                                at={{x: at.x + (isLast ? -0.35 : 0.35), y: at.y + (at.y > view.y - 1.5 ? -0.75 : 0.35)}}
                                end={isLast}
                            >
                                {name}
                            </Label>
                        </g>
                    );
                })}
            </svg>
            {plane.sliders && (
                <div className="plane-sliders">
                    {plane.sliders.map(({name, label, min, max, step, unit}) => (
                        <label key={name}>
                            <span>
                                {label}
                                <output>{show(values[name]) + unit}</output>
                            </span>
                            <input
                                type="range"
                                {...{min, max, step}}
                                aria-label={label}
                                aria-valuetext={show(values[name]) + unit}
                                value={values[name]}
                                onChange={event => setValues(known => ({...known, [name]: Number(event.target.value)}))}
                            />
                        </label>
                    ))}
                </div>
            )}
            <dl className="plane-facts" aria-live="polite">
                {facts.map(({name, count, value, tone}) => (
                    <div key={name} data-tone={tone}>
                        <dt>{name}</dt>
                        {count && (
                            <dd className="plane-count">
                                {count} {/[≤≥→]/.test(count) ? '' : '='}
                            </dd>
                        )}
                        <dd className="plane-value">{value}</dd>
                    </div>
                ))}
            </dl>
            <p className="visual-note">
                <InlineText>{caption}</InlineText>
            </p>
            {plane.points.length > 0 && (
                <p className="plane-help" id={`${id}-help`}>
                    {text.planeHelp}
                </p>
            )}
        </section>
    );
}
