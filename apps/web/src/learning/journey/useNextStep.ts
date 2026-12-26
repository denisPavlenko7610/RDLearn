import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {findNextStep, loadNextStepProgress, type NextStep} from './next-step';
import type {CoursePackage} from '../content/preview-content';

export type NextStepState = {status: 'loading' | 'error'} | {status: 'ready'; step: NextStep | null};

const loading: NextStepState = {status: 'loading'};

export async function fetchCourse(courseId: string): Promise<CoursePackage> {
    const response = await fetch('/api/v1/courses/' + encodeURIComponent(courseId));
    if (!response.ok) throw new Error('Course request failed.');
    return (await response.json()) as CoursePackage;
}

/**
 * Next step for a page that shows one lesson or exercise.
 * It is calculated again for every `savedKey`; undefined means the progress is not saved yet.
 */
export function useNextStep(courseId: string | undefined, savedKey: string | undefined): NextStepState {
    const database: ProgressDatabase = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [calculated, setCalculated] = useState<{key: string; state: NextStepState}>();

    useEffect(() => {
        if (courseId === undefined || savedKey === undefined) return;
        let active = true;
        void Promise.all([fetchCourse(courseId), loadNextStepProgress(database)])
            .then(([course, progress]): NextStepState => ({status: 'ready', step: findNextStep(course, progress)}))
            .catch((): NextStepState => ({status: 'error'}))
            .then(state => {
                if (active) setCalculated({key: savedKey, state});
            });
        return () => {
            active = false;
        };
    }, [courseId, database, progressRevision, savedKey]);

    return calculated && calculated.key === savedKey ? calculated.state : loading;
}
