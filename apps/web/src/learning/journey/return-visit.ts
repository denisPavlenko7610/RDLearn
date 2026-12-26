import type {ExerciseAttempt} from '../../infrastructure/progress/database';
import {messages} from '../../locales/index.ts';
import {findActiveCourse, findLastLesson, type NextStepProgress} from './next-step.ts';
import {lessonPath, type CoursePackage} from '../content/preview-content.ts';
import {parseQuiz, type Quiz} from '../lessons/activities/quiz.ts';

export const returnPauseMs = 7 * 24 * 60 * 60 * 1000;

export interface ReturnVisit {
    courseId: string;
    slug: string;
    title: string;
    href: string;
}

/** The lesson to remember after a week away; null for a newcomer and after a shorter pause. */
export function findReturnVisit(
    courses: readonly CoursePackage[],
    progress: NextStepProgress,
    attempts: readonly Pick<ExerciseAttempt, 'recordedAt'>[],
    now: number,
): ReturnVisit | null {
    const lastSeen = Math.max(
        0,
        ...progress.lessons.map(record => record.lastOpenedAt),
        ...progress.drafts.map(draft => draft.updatedAt),
        ...progress.exercises.map(record => record.completedAt ?? 0),
        ...attempts.map(attempt => attempt.recordedAt),
    );
    if (lastSeen === 0 || now - lastSeen < returnPauseMs) return null;

    const course = findActiveCourse(courses, progress);
    const lesson = course && findLastLesson(course, progress);
    if (!course || !lesson) return null;
    return {courseId: course.id, slug: lesson.slug, title: lesson.title, href: lessonPath(course.id, lesson.slug)};
}

export interface LessonRecall {
    skill?: string;
    quiz?: Quiz;
}

/** One thing to remember and the lesson's own easy question, both taken from its text. */
export function getLessonRecall(markdown: string): LessonRecall {
    const text = markdown.replace(/\r\n/g, '\n');
    const heading = `## ${messages.lesson.summaryHeading}\n`;
    const summary = text.split(heading)[1]?.split('\n## ')[0].trim() ?? '';
    const bullet = /^- (.+)$/m.exec(summary)?.[1];
    const sentence = /^.+?[.!?](?=\s|$)/.exec(summary.split('\n')[0])?.[0];
    const skill = (bullet ?? sentence)?.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '');
    const quiz = /^```quiz(?:[ \t][^\n]*)?\n([\s\S]*?)^```/m.exec(text)?.[1];
    return {skill, quiz: (quiz === undefined ? null : parseQuiz(quiz)) ?? undefined};
}
