import {useEffect, useMemo, useState} from 'react';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {framesPerSecond, type MotionPicture} from './motions.ts';
import {Drawn} from './PlaneShapes';
import {show, view} from './planes.ts';
import './plane.css';
import './motion.css';

/** A short simulation: the learner starts it, changes the numbers and starts it again. */
export function LessonMotion({picture}: {picture: MotionPicture}) {
    const {motion, caption} = picture;
    const text = messages.lesson.visual;
    const [values, setValues] = useState(picture.values);
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(false);
    const frames = useMemo(() => motion.run(values), [motion, values]);
    const last = frames.length - 1;
    const at = Math.min(index, last);
    const {shapes, facts} = frames[at];

    useEffect(() => {
        if (!playing) return;
        let request = 0;
        let begun: number | undefined;
        const from = index;
        const tick = (now: number) => {
            begun ??= now;
            const next = Math.min(last, from + Math.round(((now - begun) / 1000) * framesPerSecond));
            setIndex(next);
            if (next === last) setPlaying(false);
            else request = requestAnimationFrame(tick);
        };
        request = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(request);
        // The frame counter moves inside the effect; only a new run or a new setting starts it again.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playing, last, values]);

    const change = (name: string, value: number) => {
        setValues(known => ({...known, [name]: value}));
        setIndex(0);
    };
    const toggle = () => {
        if (!playing && at === last) setIndex(0);
        setPlaying(!playing);
    };

    return (
        <section className="lesson-step visual plane motion" aria-label={text.motion(motion.title)}>
            <p className="lesson-step-label">{text.motion(motion.title)}</p>
            <svg
                className="plane-view"
                viewBox={`${-view.x} ${-view.y} ${view.x * 2} ${view.y * 2}`}
                role="img"
                aria-label={motion.title}
            >
                {shapes.map((shape, position) => (
                    <Drawn key={position} shape={shape} />
                ))}
            </svg>
            <div className="motion-controls">
                <Button variant="primary" className="visual-play" onClick={toggle}>
                    {playing ? text.pause : text.play}
                </Button>
                <input
                    type="range"
                    min={0}
                    max={last}
                    value={at}
                    aria-label={text.motionTime}
                    aria-valuetext={text.motions.seconds(show(at / framesPerSecond))}
                    onChange={event => {
                        setPlaying(false);
                        setIndex(Number(event.currentTarget.value));
                    }}
                />
                <span className="visual-count">{text.motions.seconds((at / framesPerSecond).toFixed(1))}</span>
            </div>
            <div className="plane-sliders">
                {motion.sliders.map(({name, label, range: [min, max, step], unit = ''}) =>
                    min === 0 && max === 1 && step === 1 ? (
                        <label key={name} className="motion-switch">
                            <input
                                type="checkbox"
                                checked={values[name] === 1}
                                onChange={event => change(name, event.target.checked ? 1 : 0)}
                            />
                            <span>{label}</span>
                        </label>
                    ) : (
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
                                onChange={event => change(name, Number(event.target.value))}
                            />
                        </label>
                    ),
                )}
            </div>
            <dl className="plane-facts">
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
        </section>
    );
}
