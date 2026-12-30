import {useEffect, useRef, useState} from 'react';
import {LessonPlaceRepository} from '../../infrastructure/progress/lesson-place-repository';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {messages} from '../../locales/index.ts';
import {isMotionAllowed} from '../../appearance/use-motion';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {findStepIndex, type LessonPlan} from './lesson-steps';
import {readWholeLesson, saveWholeLesson} from './lesson-view';

interface ScrollTarget {
    id: string;
    behavior: 'instant' | 'smooth';
    focus: boolean;
}

function readLinkedHeading(): string {
    try {
        return decodeURIComponent(window.location.hash.slice(1));
    } catch {
        return '';
    }
}

/**
 * Shows a lesson one step at a time: the steps of a chapter come one under another, a new chapter takes the place of the
 * old one. `plan` must stay the same object while the lesson does not change.
 */
export function useLessonSteps(lessonId: string, plan: LessonPlan) {
    const {steps, chapters} = plan;
    const database = useProgressDatabase();
    const [whole, setWhole] = useState(readWholeLesson);
    /** Index of the furthest opened step; the learner can return to any step up to it. */
    const [current, setCurrent] = useState(0);
    /** Index of the chapter on the screen. */
    const [chapter, setChapter] = useState(0);
    const [target, setTarget] = useState<ScrollTarget | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const open = (index: number, next: ScrollTarget) => {
            setCurrent(previous => Math.max(previous, index));
            setChapter(steps[index].chapter);
            setTarget(next);
        };
        const openLinked = (focus: boolean) => {
            const id = readLinkedHeading();
            const index = findStepIndex(steps, id);
            if (index >= 0) open(index, {id, behavior: 'instant', focus});
            return index >= 0;
        };
        const onHashChange = () => openLinked(true);

        const linked = openLinked(false);
        window.addEventListener('hashchange', onHashChange);
        void new LessonPlaceRepository(database)
            .get(lessonId)
            .then(saved => {
                const index = saved === undefined ? -1 : findStepIndex(steps, saved);
                if (!active || index <= 0) return;
                if (linked || readWholeLesson()) setCurrent(previous => Math.max(previous, index));
                else open(index, {id: steps[index].id, behavior: 'instant', focus: false});
            })
            // The page already reports that the storage is unavailable; the lesson starts from the first step.
            .catch(() => undefined);
        return () => {
            active = false;
            window.removeEventListener('hashchange', onHashChange);
        };
    }, [database, lessonId, steps]);

    useEffect(() => {
        const place = target && document.getElementById(target.id);
        if (!place) return;
        if (target.focus) place.focus({preventScroll: true});
        place.scrollIntoView({block: 'start', behavior: isMotionAllowed() ? target.behavior : 'instant'});
    }, [target]);

    /** The last step that the learner sees: an opened chapter shows everything that was opened in it. */
    const shown = Math.min(Math.max(current, chapters[chapter].first), chapters[chapter].last);

    const openedAt = useRef(-Infinity);

    function open(index: number) {
        setChapter(steps[index].chapter);
        // A quick second press lands on the step at once: two smooth scrolls would stop half way.
        const quick = performance.now() - openedAt.current < 700;
        openedAt.current = performance.now();
        setTarget({id: steps[index].id, behavior: quick ? 'instant' : 'smooth', focus: true});
        // An old section link would win over the saved place after a reload.
        if (window.location.hash) {
            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
        }
    }

    function next() {
        const index = shown + 1;
        if (!steps[index]) return;
        open(index);
        // Going forward again after a return does not move the saved place.
        if (index <= current) return;
        setCurrent(index);
        void new LessonPlaceRepository(database).save(lessonId, steps[index].id).then(
            () => setSaveError(null),
            error => setSaveError(getProgressStorageErrorMessage(error, messages.lesson.steps.saveError)),
        );
    }

    /** Returns to the beginning of a chapter that is already open. */
    function showChapter(index: number) {
        const target = chapters[index];
        if (target && target.first <= current) open(target.first);
    }

    function showWhole(enabled: boolean) {
        setWhole(enabled);
        saveWholeLesson(enabled);
    }

    return {current, chapter, shown, whole, saveError, next, showChapter, showWhole};
}
