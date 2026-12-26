import {useEffect, useState} from 'react';
import {LessonPlaceRepository} from '../../infrastructure/progress/lesson-place-repository';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {messages} from '../../locales/index.ts';
import {isMotionAllowed} from '../../appearance/use-motion';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {findStepIndex, type LessonStep} from './lesson-steps';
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

/** Shows a lesson one step at a time. `steps` must stay the same object while the lesson does not change. */
export function useLessonSteps(lessonId: string, steps: readonly LessonStep[]) {
    const database = useProgressDatabase();
    const [whole, setWhole] = useState(readWholeLesson);
    /** Index of the furthest opened step; the learner can return to any step up to it. */
    const [current, setCurrent] = useState(0);
    /** Index of the step on the screen. */
    const [shown, setShown] = useState(0);
    const [target, setTarget] = useState<ScrollTarget | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const open = (index: number, next: ScrollTarget) => {
            setCurrent(previous => Math.max(previous, index));
            setShown(index);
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
        const heading = target && document.getElementById(target.id);
        if (!heading) return;
        if (target.focus) heading.focus({preventScroll: true});
        heading.scrollIntoView({block: 'start', behavior: isMotionAllowed() ? target.behavior : 'instant'});
    }, [target]);

    /** Puts another step on the screen in place of this one. */
    function show(index: number) {
        const step = steps[index];
        if (!step) return;
        setShown(index);
        setTarget({id: step.id, behavior: 'smooth', focus: true});
        // An old section link would win over the saved place after a reload.
        if (window.location.hash) {
            window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
        }
    }

    function next() {
        const step = steps[shown + 1];
        if (!step) return;
        show(shown + 1);
        // Going forward again after a return does not move the saved place.
        if (shown < current) return;
        setCurrent(shown + 1);
        void new LessonPlaceRepository(database).save(lessonId, step.id).then(
            () => setSaveError(null),
            error => setSaveError(getProgressStorageErrorMessage(error, messages.lesson.steps.saveError)),
        );
    }

    function showWhole(enabled: boolean) {
        setWhole(enabled);
        saveWholeLesson(enabled);
    }

    return {current, shown, whole, saveError, show, next, showWhole};
}
