import {messages} from '../../locales/index.ts';
import {UnlockRibbon} from './UnlockRibbon';
import type {LevelView} from './levels';

const text = messages.levels.lock;

/** Why the level is closed and two ways to open it. */
export function LevelLock({previous}: {previous: LevelView & {courseId: string}}) {
    return (
        <section className="card level-lock" aria-labelledby="level-lock-title">
            <h2 id="level-lock-title">{text.title}</h2>
            <p>{text.description(messages.levels.name(previous.number, previous.title))}</p>
            <div className="level-lock-actions">
                <a className="button-primary" href={'/learn/' + previous.courseId}>
                    {text.openPrevious}
                </a>
                <a className="button-secondary unlock-button" href="?free=1">
                    {text.unlock}
                    <UnlockRibbon />
                </a>
            </div>
            <p>{text.free}</p>
        </section>
    );
}
