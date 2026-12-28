import {useEffect, useState} from 'react';
import {Button} from '../../components/ui';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import {saveSelfCredit} from '../catalog/direction-progress';
import type {CourseManifest} from '../content/preview-content';
import {firstLessonPath} from '../content/preview-content';
import {useIntroduction} from './useIntroduction';
import './introduction.css';

const text = messages.introduction;

/** On the first lesson of a subject: the introduction for those who have not taken it. The lesson stays open. */
export function IntroductionOffer({courseId}: {courseId: string}) {
    const database = useProgressDatabase();
    const introduction = useIntroduction();
    const [startsSubject, setStartsSubject] = useState(false);
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);

    // Higher levels come after the first one, so they need no introduction.
    useEffect(() => {
        let active = true;
        void fetch('/api/v1/courses')
            .then(async response => {
                if (!response.ok) return;
                const {ladders = []} = (await response.json()) as CourseManifest;
                if (active) setStartsSubject(ladders.some(ladder => ladder.levels[0]?.courseId === courseId));
            })
            .catch(() => {
                // The lesson works without the offer.
            });
        return () => {
            active = false;
        };
    }, [courseId]);

    if (!startsSubject || introduction?.status !== 'open') return null;
    const {course} = introduction;

    async function credit() {
        setSaving(true);
        setFailed(false);
        try {
            await saveSelfCredit(database, course.id, course.creditRevision ?? 1);
        } catch {
            setFailed(true);
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="introduction-offer" aria-labelledby="introduction-offer-title">
            <h2 id="introduction-offer-title">{text.offerTitle}</h2>
            <p>{text.offer}</p>
            <div className="introduction-actions">
                <a className="button-secondary" href={firstLessonPath(course)}>
                    {text.open}
                </a>
                <Button disabled={saving} onClick={() => void credit()}>
                    {text.known}
                </Button>
            </div>
            {failed && <p role="alert">{text.saveFailed}</p>}
        </section>
    );
}
