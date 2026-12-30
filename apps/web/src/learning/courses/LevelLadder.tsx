import {Icon} from '../../components/Icon';
import {messages} from '../../locales/index.ts';
import type {LadderView, LevelView} from './levels';
import './level-ladder.css';

const text = messages.levels;

/** All levels of one subject and the progress over the whole way. */
export function LevelLadder({ladder, currentCourseId}: {ladder: LadderView; currentCourseId?: string}) {
    const titleId = `ladder-${ladder.id}`;
    const reached = ladder.levels.filter(({state}) => state === 'done' || state === 'open').length;
    return (
        <section className="card level-ladder" aria-labelledby={titleId}>
            <div className="level-ladder-head">
                <h2 id={titleId}>
                    <a href={'/courses/' + ladder.id}>{ladder.title}</a>
                </h2>
                <span>{text.reached(reached, ladder.levels.length)}</span>
                <strong>{ladder.percentage}%</strong>
            </div>
            <progress aria-label={text.total(ladder.title)} max="100" value={ladder.percentage} />
            <ol>
                {ladder.levels.map(level => (
                    <Level key={level.number} level={level} current={level.courseId === currentCourseId} />
                ))}
            </ol>
        </section>
    );
}

function Level({level, current}: {level: LevelView; current: boolean}) {
    const {number, title, description, href, state, completedCount, totalCount} = level;
    return (
        <li data-state={state}>
            <span className="level-marker" aria-hidden="true">
                {state === 'done' ? (
                    <Icon name="check" size={18} />
                ) : state === 'open' ? (
                    number
                ) : (
                    <Icon name="lock" size={18} />
                )}
            </span>
            <div className="level-copy">
                {href ? (
                    <a href={href} aria-current={current ? 'page' : undefined}>
                        {text.name(number, title)}
                    </a>
                ) : (
                    <strong>{text.name(number, title)}</strong>
                )}
                {description && <p>{description}</p>}
                <p className="level-facts">
                    {text.states[state]}
                    {state !== 'soon' && ` · ${messages.course.exerciseCount(completedCount, totalCount)}`}
                </p>
            </div>
        </li>
    );
}
