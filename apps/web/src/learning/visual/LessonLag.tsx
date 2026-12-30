import {useState} from 'react';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {idleWorkers, isReached, runMinute, type LagPicture, type LagSetup} from './lag.ts';
import './lag.css';

const width = 300;
const height = 90;

/** A stream the learner sizes: partitions, workers and the key change, the queue of a minute follows. */
export function LessonLag({picture}: {picture: LagPicture}) {
    const text = messages.lesson.visual.lag;
    const {task, rate, speed, burst, limit, keys, caption} = picture;
    const [setup, setSetup] = useState<LagSetup>({parts: picture.parts[0], workers: picture.workers[0], key: 0});
    const {line, parts} = runMinute(picture, setup);
    const last = Math.round(line[line.length - 1]);
    const top = Math.max(limit * 2, ...line, 1);
    const points = line.map((count, second) => `${(second * width) / 60},${height - (count / top) * height}`);
    const idle = idleWorkers(setup);
    const reached = isReached(picture, setup);
    const stepper = (name: 'parts' | 'workers') => (
        <div className="lag-stepper" role="group" aria-label={text[name]}>
            <span>{text[name]}</span>
            <button
                type="button"
                aria-label={text.fewer(text[name])}
                disabled={setup[name] === picture[name][0]}
                onClick={() => setSetup(before => ({...before, [name]: before[name] - 1}))}
            >
                −
            </button>
            <b>{setup[name]}</b>
            <button
                type="button"
                aria-label={text.more(text[name])}
                disabled={setup[name] === picture[name][1]}
                onClick={() => setSetup(before => ({...before, [name]: before[name] + 1}))}
            >
                +
            </button>
        </div>
    );
    return (
        <section className="lesson-step visual lag-visual" aria-label={text.title}>
            <p className="lesson-step-label">{text.title}</p>
            <p>
                <InlineText>{task}</InlineText>
            </p>
            <p className="lag-facts">{text.facts(rate, speed, burst)}</p>
            <div className="lag-controls">
                {stepper('parts')}
                {stepper('workers')}
                {keys.length > 1 && (
                    <div className="lag-keys" role="group" aria-label={text.key}>
                        <span>{text.key}</span>
                        {keys.map(({name}, key) => (
                            <button
                                key={name}
                                type="button"
                                aria-pressed={setup.key === key}
                                onClick={() => setSetup(before => ({...before, key}))}
                            >
                                {name}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <figure className="lag-chart" data-state={last > limit ? 'over' : 'fine'}>
                <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
                    <polygon points={`0,${height} ${points.join(' ')} ${width},${height}`} />
                    <polyline points={points.join(' ')} />
                </svg>
                <figcaption>
                    <span>{text.minute}</span>
                    <strong>{text.waits(last)}</strong>
                </figcaption>
            </figure>
            <ol className="lag-parts">
                {parts.map(({waits, worker}, part) => (
                    <li key={part} data-state={waits > limit ? 'over' : 'fine'}>
                        <b>{text.part(part + 1)}</b>
                        <span>{text.reader(worker + 1)}</span>
                        <span className="lag-waits">{text.waits(Math.round(waits))}</span>
                    </li>
                ))}
            </ol>
            <p className="visual-note" role="status">
                {reached ? (
                    <InlineText>{`${text.reached} ${caption}`}</InlineText>
                ) : idle ? (
                    text.idle(idle)
                ) : (
                    text.goal(limit)
                )}
            </p>
        </section>
    );
}
