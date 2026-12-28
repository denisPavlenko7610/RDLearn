import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {StartRepository, type StartAnswers} from '../../infrastructure/progress/start-repository.ts';
import {selfCreditCourseId, selfCreditPrefix} from '../catalog/direction-progress.ts';
import {introductionCourseId, type CoursePackage} from '../content/preview-content.ts';
import {isPassed} from '../courses/levels.ts';
import {loadNextStepProgress, type NextStepProgress} from './next-step.ts';

/**
 * - `open`: a newcomer still has it ahead;
 * - `done`: every lesson is finished or confirmed by a check;
 * - `credited`: the learner pressed "I know this";
 * - `skipped`: not needed, by the answer on `/start` or by work in another course.
 */
export type IntroductionStatus = 'open' | 'done' | 'credited' | 'skipped';

/**
 * The answer is read every time and never turned into a saved credit:
 * a new answer changes only its own part and takes no progress away.
 */
export function assessIntroduction(
    course: CoursePackage,
    progress: NextStepProgress,
    experience: StartAnswers['experience'],
    selfCredited: boolean,
): IntroductionStatus {
    if (isPassed(course, progress)) return 'done';
    if (selfCredited) return 'credited';
    if (experience !== undefined) return experience === 'new' ? 'open' : 'skipped';
    return hasWorkElsewhere(course, progress) ? 'skipped' : 'open';
}

/** Opening a lesson is not work: a visitor who only looks around may still need the introduction. */
function hasWorkElsewhere(course: CoursePackage, {lessons, exercises}: NextStepProgress): boolean {
    const own = new Set(
        course.modules.flatMap(module =>
            module.lessons.flatMap(lesson => [lesson.id, ...lesson.exercises.map(({id}) => id)]),
        ),
    );
    return (
        lessons.some(record => record.completedAt !== undefined && !own.has(record.lessonId)) ||
        exercises.some(
            record => (record.attempts > 0 || record.completedAt !== undefined) && !own.has(record.exerciseId),
        )
    );
}

export async function readIntroductionStatus(
    database: ProgressDatabase,
    course: CoursePackage,
): Promise<IntroductionStatus> {
    const [progress, start, credits] = await Promise.all([
        loadNextStepProgress(database),
        new StartRepository(database).read(),
        database.metadata.where('key').startsWith(selfCreditPrefix).primaryKeys(),
    ]);
    return assessIntroduction(
        course,
        progress,
        start.experience,
        credits.some(key => selfCreditCourseId(key) === course.id),
    );
}

/** Courses for the home page: a newcomer starts with the introduction, a finished one gives way to the subjects. */
export function orderCourses(
    courses: readonly CoursePackage[],
    status: IntroductionStatus | undefined,
    experience: StartAnswers['experience'],
): CoursePackage[] {
    const introduction = courses.filter(course => course.id === introductionCourseId);
    const subjects = courses.filter(course => course.id !== introductionCourseId);
    if (status === 'done' || status === 'credited') return subjects;
    return status === 'open' && experience === 'new' ? [...introduction, ...subjects] : [...subjects, ...introduction];
}
