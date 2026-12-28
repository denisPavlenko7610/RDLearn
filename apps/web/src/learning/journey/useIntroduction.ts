import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {introductionCourseId, type CoursePackage} from '../content/preview-content';
import {readIntroductionStatus, type IntroductionStatus} from './introduction';
import {fetchCourse} from './useNextStep';

export interface Introduction {
    course: CoursePackage;
    status: IntroductionStatus;
}

/** The introduction and whether the learner needs it; undefined while loading or when it is unavailable. */
export function useIntroduction(): Introduction | undefined {
    const database = useProgressDatabase();
    const [introduction, setIntroduction] = useState<Introduction>();

    useEffect(() => {
        let active = true;
        let subscription: {unsubscribe: () => void} | undefined;
        void fetchCourse(introductionCourseId)
            .then(course => {
                if (!active) return;
                subscription = liveQuery(() => readIntroductionStatus(database, course)).subscribe({
                    next: status => setIntroduction({course, status}),
                    error: () => setIntroduction(undefined),
                });
            })
            .catch(() => {
                // The page works without the offer.
            });
        return () => {
            active = false;
            subscription?.unsubscribe();
        };
    }, [database]);

    return introduction;
}
