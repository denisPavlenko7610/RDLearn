import {useEffect, useMemo, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import type {ExerciseProgress} from '../../infrastructure/progress/database';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Icon} from '../../components/Icon';
import {messages} from '../../locales/index.ts';
import {exerciseOfDraft} from '../content/course-language.ts';
import {exercisePath, type PreviewExerciseLink} from '../content/preview-content';
import {lessonExerciseState, type LessonExerciseState} from './lesson-view';

interface ExerciseSnapshot {
    id: string;
    records: ReadonlyMap<string, ExerciseProgress>;
    drafts: ReadonlySet<string>;
}

/** Exercises at the end of the lesson, with the current saved state. */
export function LessonExerciseList({
    exercises,
}: {
    exercises: readonly PreviewExerciseLink[];
}) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const exerciseIds = useMemo(() => exercises.map(({id}) => id), [exercises]);
    const snapshotId = exerciseIds.join('\0');
    const [snapshot, setSnapshot] = useState<ExerciseSnapshot | null>();

    useEffect(() => {
        let active = true;
        void Promise.all([database.exerciseProgress.bulkGet(exerciseIds), database.drafts.toArray()])
            .then(([records, drafts]) => {
                if (!active) return;
                setSnapshot({
                    id: snapshotId,
                    records: new Map(records.filter((record): record is ExerciseProgress => record !== undefined)
                        .map(record => [record.exerciseId, record])),
                    drafts: new Set(drafts.map(({exerciseId}) => exerciseOfDraft(exerciseId))),
                });
            })
            .catch(() => {
                if (active) setSnapshot(null);
            });
        return () => {
            active = false;
        };
    }, [database, exerciseIds, progressRevision, snapshotId]);

    const currentSnapshot = snapshot?.id === snapshotId ? snapshot : undefined;
    return (
        <section className="lesson-exercises" aria-labelledby="lesson-exercises-title">
            <h2 id="lesson-exercises-title" tabIndex={-1}>{messages.lesson.exercises}</h2>
            <p>{messages.lesson.exercisesHint}</p>
            <ol className="row-list">
                {exercises.map((exercise, index) => {
                    const state: LessonExerciseState | undefined = currentSnapshot
                        ? lessonExerciseState(
                              exercise,
                              currentSnapshot.records.get(exercise.id),
                              currentSnapshot.drafts.has(exercise.id),
                          )
                        : undefined;
                    return (
                        <li key={exercise.id}>
                            <span className="row-marker" aria-hidden="true">{index + 1}</span>
                            <a href={exercisePath(exercise)}>
                                {exercise.title}
                                {exercise.requestedBy && (
                                    <small className="row-note">
                                        {messages.lesson.requestedBy(
                                            messages.companions.crew[exercise.requestedBy].name,
                                        )}
                                    </small>
                                )}
                            </a>
                            <span className="lesson-exercise-status" data-state={state ?? (snapshot === null ? 'error' : 'loading')}>
                                {state
                                    ? messages.lesson.exerciseStates[state]
                                    : snapshot === null
                                      ? messages.course.progressError
                                      : messages.course.loadingProgress}
                            </span>
                            <span className="row-meta">
                                {messages.practiceCatalog.difficultyLabels[exercise.difficulty]}
                            </span>
                            <Icon name="arrow" size={18}/>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}