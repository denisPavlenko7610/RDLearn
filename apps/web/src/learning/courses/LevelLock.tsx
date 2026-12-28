import {useState} from 'react';
import {Button} from '../../components/ui';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import {saveSelfCredit} from '../catalog/direction-progress';
import {fetchCourse} from '../journey/useNextStep';
import type {LevelView} from './levels';

const text = messages.levels.lock;

/** Why the level is closed and two ways to open it. */
export function LevelLock({previous}: {previous: LevelView & {courseId: string}}) {
    const database = useProgressDatabase();
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);

    async function skip() {
        setSaving(true);
        setFailed(false);
        try {
            const course = await fetchCourse(previous.courseId);
            await saveSelfCredit(database, course.id, course.creditRevision ?? 1);
        } catch {
            setFailed(true);
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="card level-lock" aria-labelledby="level-lock-title">
            <h2 id="level-lock-title">{text.title}</h2>
            <p>{text.description(messages.levels.name(previous.number, previous.title))}</p>
            <div className="level-lock-actions">
                <a className="button-primary" href={'/learn/' + previous.courseId}>
                    {text.openPrevious}
                </a>
                <Button disabled={saving} onClick={() => void skip()}>
                    {text.skip}
                </Button>
            </div>
            {failed && <p role="alert">{text.saveFailed}</p>}
        </section>
    );
}
