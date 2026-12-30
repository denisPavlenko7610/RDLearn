import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {selfCreditCourseId, selfCreditPrefix} from '../catalog/direction-progress';
import type {CourseManifest, LevelLadder} from '../content/preview-content';
import {loadNextStepProgress} from '../journey/next-step';
import {fetchCourse} from '../journey/useNextStep';
import {buildLadder, type LadderView} from './levels';

/** One technology, the technologies of a course or the ones where some lesson was opened. */
export type LadderChoice = {ladderId: string} | {courseId: string | undefined} | 'started';

export type LaddersState = {status: 'loading' | 'error'} | {status: 'ready'; ladders: LadderView[]};

function chooseLadders(ladders: LevelLadder[], choice: LadderChoice, opened: ReadonlySet<string>): LevelLadder[] {
    if (choice === 'started') {
        const started = ladders.filter(({levels}) => levels.some(level => level.lessonIds?.some(id => opened.has(id))));
        return started.length > 0 ? started : ladders.filter(({id}) => id === 'csharp');
    }
    if ('ladderId' in choice) return ladders.filter(({id}) => id === choice.ladderId);
    return ladders.filter(({levels}) =>
        levels.some(({courseId}) => courseId !== undefined && courseId === choice.courseId),
    );
}

/** Levels with the saved progress; follows the progress while the page is open. */
export function useLadders(choice: LadderChoice): LaddersState {
    const database = useProgressDatabase();
    const [state, setState] = useState<LaddersState>({status: 'loading'});
    const key = JSON.stringify(choice);

    useEffect(() => {
        let active = true;
        let subscription: {unsubscribe: () => void} | undefined;
        const choice = JSON.parse(key) as LadderChoice;
        async function load() {
            const response = await fetch('/api/v1/courses');
            if (!response.ok) throw new Error('Course list request failed.');
            const manifest = (await response.json()) as CourseManifest;
            const opened = new Set(
                choice === 'started' ? await database.lessonProgress.toCollection().primaryKeys() : [],
            );
            const ladders = chooseLadders(manifest.ladders ?? [], choice, opened);
            const ids = [...new Set(ladders.flatMap(ladder => ladder.levels.flatMap(({courseId}) => courseId ?? [])))];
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
    }, [database, key]);

    return state;
}
