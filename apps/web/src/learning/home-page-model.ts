import type {LessonProgress} from '../infrastructure/progress/database';
import type {CoursePackage} from './preview-content';

export type ContinueLearningDestination = {
    href: string;
    courseTitle: string;
    lessonTitle: string;
    resumed: boolean;
};

export function findContinueLearningDestination(
    courses: CoursePackage[],
    openedLessons: LessonProgress[],
): ContinueLearningDestination | null {
    const lessons = courses.flatMap(course =>
        course.modules.flatMap(module =>
            module.lessons.map(lesson => ({
                href: '/learn/' + course.id + '/' + lesson.slug,
                courseTitle: course.title,
                lessonTitle: lesson.title,
                id: lesson.id,
            })),
        ),
    );
    const lessonsById = new Map(lessons.map(lesson => [lesson.id, lesson]));
    const mostRecent = [...openedLessons]
        .sort((left, right) => right.lastOpenedAt - left.lastOpenedAt)
        .map(progress => lessonsById.get(progress.lessonId))
        .find((lesson): lesson is (typeof lessons)[number] => lesson !== undefined);

    if (mostRecent) {
        return {
            href: mostRecent.href,
            courseTitle: mostRecent.courseTitle,
            lessonTitle: mostRecent.lessonTitle,
            resumed: true,
        };
    }

    const firstLesson = lessons[0];
    return firstLesson
        ? {
              href: firstLesson.href,
              courseTitle: firstLesson.courseTitle,
              lessonTitle: firstLesson.lessonTitle,
              resumed: false,
          }
        : null;
}
