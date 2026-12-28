import type {ExerciseProgress} from '../../infrastructure/progress/database';
import type {CoursePackage, PreviewExerciseLink} from '../content/preview-content';

/** 'updated': solved before the exercise got a new revision. */
export type ExerciseState = 'solved' | 'updated' | 'unsolved';

export function exerciseState(
    exercise: Pick<PreviewExerciseLink, 'revision'>,
    record: ExerciseProgress | undefined,
): ExerciseState {
    if (record?.completedAt === undefined) return 'unsolved';
    return (record.completedRevision ?? record.contentRevision) === exercise.revision ? 'solved' : 'updated';
}

export interface CourseProgress {
    completedExerciseIds: Set<string>;
    updatedExerciseIds: Set<string>;
    completedCount: number;
    totalCount: number;
    percentage: number | null;
}

export function calculateCourseProgress(
    course: Pick<CoursePackage, 'modules'>,
    records: readonly (ExerciseProgress | undefined)[],
): CourseProgress {
    const exercises = [
        ...new Map(
            course.modules.flatMap(module =>
                module.lessons.flatMap(lesson => lesson.exercises.map(exercise => [exercise.id, exercise])),
            ),
        ).values(),
    ];
    const recordsById = new Map<string, ExerciseProgress>();
    for (const record of records) {
        if (record) recordsById.set(record.exerciseId, record);
    }

    const idsInState = (state: ExerciseState) =>
        new Set(
            exercises
                .filter(exercise => exerciseState(exercise, recordsById.get(exercise.id)) === state)
                .map(exercise => exercise.id),
        );
    const completedExerciseIds = idsInState('solved');
    const required = exercises.filter(exercise => !exercise.optional);
    const totalCount = required.length;
    const completedCount = required.filter(exercise => completedExerciseIds.has(exercise.id)).length;

    return {
        completedExerciseIds,
        updatedExerciseIds: idsInState('updated'),
        completedCount,
        totalCount,
        percentage: totalCount === 0 ? null : Math.round((completedCount / totalCount) * 100),
    };
}
