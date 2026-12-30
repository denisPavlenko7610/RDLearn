import {useState} from 'react';
import {messages} from '../../locales/index.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {costOf, healthyShare, isSolved, measure, type CapacityPicture} from './capacity.ts';
import './capacity.css';

const state = (busy: number | null) =>
    busy === null ? 'absent' : busy > 1 ? 'over' : busy > healthyShare ? 'tight' : 'fine';

/** A system the learner sizes: the numbers of machines change, the load on every layer follows. */
export function LessonCapacity({picture}: {picture: CapacityPicture}) {
    const text = messages.lesson.visual.capacity;
    const {task, budget, layers, survives, caption} = picture;
    const [counts, setCounts] = useState(() => layers.map(({min}) => min));
    const [isBroken, setBroken] = useState(false);
    const states = measure(picture, counts, isBroken);
    const cost = costOf(picture, counts);
    const solved = isSolved(picture, counts);
    const change = (index: number, step: number) =>
        setCounts(before => before.map((count, position) => (position === index ? count + step : count)));
    return (
        <section className="lesson-step visual capacity-visual" aria-label={text.title}>
            <p className="lesson-step-label">{text.title}</p>
            <p>
                <InlineText>{task}</InlineText>
            </p>
            <ol className="capacity-layers">
                {layers.map(({name, min, max, each, price}, index) => {
                    const {load, busy} = states[index];
                    const percent = busy === null ? 0 : Math.min(999, Math.round(busy * 100));
                    return (
                        <li key={name} data-state={state(busy)}>
                            <p className="capacity-name">
                                <strong>{name}</strong>
                                <span>{text.machine(each, price)}</span>
                            </p>
                            <div className="capacity-count" role="group" aria-label={name}>
                                <button
                                    type="button"
                                    aria-label={text.remove(name)}
                                    disabled={counts[index] === min}
                                    onClick={() => change(index, -1)}
                                >
                                    −
                                </button>
                                <span>
                                    {isBroken
                                        ? text.left(Math.max(0, counts[index] - 1), counts[index])
                                        : counts[index]}
                                </span>
                                <button
                                    type="button"
                                    aria-label={text.add(name)}
                                    disabled={counts[index] === max}
                                    onClick={() => change(index, 1)}
                                >
                                    +
                                </button>
                            </div>
                            <div className="capacity-bar" aria-hidden="true">
                                <i style={{width: `${Math.min(100, percent)}%`}} />
                            </div>
                            <p className="capacity-load">
                                {text.load(Math.round(load))}
                                <b>{text.state[state(busy)](percent)}</b>
                            </p>
                        </li>
                    );
                })}
            </ol>
            <div className="capacity-total">
                <p data-over={cost > budget || undefined}>{text.cost(cost, budget)}</p>
                {survives && (
                    <button type="button" aria-pressed={isBroken} onClick={() => setBroken(before => !before)}>
                        {isBroken ? text.repair : text.break}
                    </button>
                )}
            </div>
            <p className="visual-note" role="status">
                {solved ? <InlineText>{`${text.solved} ${caption}`}</InlineText> : text.goal(survives)}
            </p>
        </section>
    );
}
