import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {selfCreditCourseId, selfCreditPrefix} from '../catalog/direction-progress';
import type {CourseManifest} from '../content/preview-content';
import {loadNextStepProgress} from '../journey/next-step';
import {fetchCourse} from '../journey/useNextStep';
import {buildLadder, type LadderView} from './levels';

export type LaddersState = {status: 'loading' | 'error'} | {status: 'ready'; ladders: LadderView[]};

/** Levels of every subject with the saved progress; follows the progress while the page is open. */
export function useLadders(): LaddersState {
    const database = useProgressDatabase();
    const [state, setState] = useState<LaddersState>({status: 'loading'});

    useEffect(() => {
        let active = true;
        let subscription: {unsubscribe: () => void} | undefined;
        async function load() {
            const response = await fetch('/api/v1/courses');
            if (!response.ok) throw new Error('Course list request failed.');
            const {ladders = []} = (await response.json()) as CourseManifest;
            const ids = ladders.flatMap(ladder => ladder.levels.flatMap(({courseId}) => courseId ?? []));
            const packages = new Map(await Promise.all(ids.map(async id => [id, await fetchCourse(id)] as const)));
            if (!active) return;
            subscription = liveQuery(async () => {
                const [progress, credits] = await Promise.all([
                    loadNextStepProgress(database),
                    database.metadata.where('key').startsWith(selfCreditPrefix).primaryKeys(),
                ]);
                const skipped = new Set(credits.map(selfCreditCourseId));
                return ladders.map(ladder => buildLadder(ladder, packages, progress, skipped));
            }).subscribe({
                next: views => setState({status: 'ready', ladders: views}),
                error: () => setState({status: 'error'}),
            });
        }
        void load().catch(() => {
            if (active) setState({status: 'error'});
        });
        return () => {
            active = false;
            subscription?.unsubscribe();
        };
    }, [database]);

    return state;
}
