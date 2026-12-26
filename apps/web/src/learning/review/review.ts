import type {LessonProgress, ProgressDatabase, QuestionReview} from '../../infrastructure/progress/database';
import type {NextStepProgress} from '../journey/next-step';
import type {CoursePackage} from '../content/preview-content';

/** Days before each repetition: the first one counts from the completed lesson, the others from the last answer. */
export const reviewIntervals = [1, 3, 7] as const;
/** A day never brings more, however many questions wait. */
export const reviewsPerDay = 5;
/** After a break this long the learner has just arrived; earlier a review would interrupt the lesson. */
const arrivalPauseMs = 30 * 60 * 1000;

export interface DueQuestion {
    id: string;
    lessonSlug: string;
}

/** Number of the local calendar day. It ignores the length of a day, so a clock change does not move it. */
export function calendarDay(time: number): number {
    const date = new Date(time);
    return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** Null when the question was remembered after every interval and does not come back. */
function dueDay(step: number, since: number, now: number): number | null {
    if (step >= reviewIntervals.length) return null;
    const today = calendarDay(now);
    const from = calendarDay(since);
    // A date after tomorrow is a mistake of the clock, not a time zone: do not wait for it.
    return from > today + 1 ? today : from + reviewIntervals[step];
}

function isDue(review: QuestionReview, now: number): boolean {
    const day = dueDay(review.step, review.reviewedAt, now);
    return day !== null && day <= calendarDay(now);
}

/** Remembered: the next interval. Forgotten: tomorrow again. An answer given too early changes nothing. */
export function answerReview(
    previous: QuestionReview | undefined,
    questionId: string,
    correct: boolean,
    now: number,
): QuestionReview {
    if (previous && !isDue(previous, now)) return previous;
    return {questionId, step: correct ? (previous?.step ?? 0) + 1 : 0, reviewedAt: now};
}

/**
 * Today's questions, the longest waiting first. Only questions that exist in the course are listed,
 * so the record of a removed question is simply never used.
 */
export function findDueQuestions(
    course: CoursePackage,
    lessons: readonly LessonProgress[],
    reviews: readonly QuestionReview[],
    now: number,
): DueQuestion[] {
    const today = calendarDay(now);
    const completed = new Map(lessons.map(record => [record.lessonId, record.completedAt]));
    const reviewed = new Map(reviews.map(review => [review.questionId, review]));
    const left = reviewsPerDay - reviews.filter(review => calendarDay(review.reviewedAt) === today).length;

    return course.modules
        .flatMap(module => module.lessons)
        .flatMap(lesson => {
            const completedAt = completed.get(lesson.id);
            if (completedAt === undefined) return [];
            return (lesson.questionIds ?? []).flatMap(id => {
                const review = reviewed.get(id);
                const day = dueDay(review?.step ?? 0, review?.reviewedAt ?? completedAt, now);
                return day !== null && day <= today ? [{id, lessonSlug: lesson.slug, day}] : [];
            });
        })
        .sort((first, second) => first.day - second.day)
        .slice(0, Math.max(0, left))
        .map(({id, lessonSlug}) => ({id, lessonSlug}));
}

export function hasJustArrived(progress: NextStepProgress, now: number): boolean {
    const lastActivity = Math.max(
        0,
        ...progress.lessons.map(record => record.lastOpenedAt),
        ...progress.exercises.map(record => record.completedAt ?? 0),
        ...progress.drafts.map(draft => draft.updatedAt),
    );
    return Math.abs(now - lastActivity) > arrivalPauseMs;
}

export async function loadDueQuestions(
    database: ProgressDatabase,
    course: CoursePackage,
    now = Date.now(),
): Promise<DueQuestion[]> {
    const [lessons, reviews] = await Promise.all([
        database.lessonProgress.toArray(),
        database.questionReviews.toArray(),
    ]);
    return findDueQuestions(course, lessons, reviews, now);
}

/** Safe to repeat: the same question answered in another tab on the same day counts once. */
export function saveReviewAnswer(
    database: ProgressDatabase,
    questionId: string,
    correct: boolean,
    now = Date.now(),
): Promise<QuestionReview> {
    return database.transaction('rw', database.questionReviews, async () => {
        const previous = await database.questionReviews.get(questionId);
        const review = answerReview(previous, questionId, correct, now);
        if (review !== previous) await database.questionReviews.put(review);
        return review;
    });
}
