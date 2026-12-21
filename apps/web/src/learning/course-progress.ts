import type {ExerciseProgress} from '../infrastructure/progress/database';
import type {CoursePackage} from './preview-content';

export interface CourseProgress {
    completedExerciseIds: Set<string>;
    completedCount: number;
    totalCount: number;
    percentage: number | null;
}

export function calculateCourseProgress(
    course: Pick<CoursePackage, 'modules'>,
    records: readonly (ExerciseProgress | undefined)[],
): CourseProgress {
    const requiredExercises = [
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

    const completedExerciseIds = new Set(
        requiredExercises.flatMap(exercise => {
            const record = recordsById.get(exercise.id);
            const completedRevision = record?.completedRevision ?? record?.contentRevision;
            return record?.completedAt !== undefined && completedRevision === exercise.revision ? [exercise.id] : [];
        }),
    );
    const totalCount = requiredExercises.length;
    const completedCount = completedExerciseIds.size;

    return {
        completedExerciseIds,
        completedCount,
        totalCount,
        percentage: totalCount === 0 ? null : Math.round((completedCount / totalCount) * 100),
    };
}
