import type {LessonProgress} from '../../infrastructure/progress/database';
import {lessonPath, type CoursePackage} from '../content/preview-content.ts';

export interface Skill {
    lessonId: string;
    text: string;
    lessonTitle: string;
    href: string;
}

/** What the completed lessons let the learner do, in course order. */
export function findSkills(courses: readonly CoursePackage[], lessons: readonly LessonProgress[]): Skill[] {
    const completed = new Set(
        lessons.filter(({completedAt}) => completedAt !== undefined).map(({lessonId}) => lessonId),
    );
    return courses.flatMap(course =>
        course.modules.flatMap(module =>
            module.lessons.flatMap(({id, slug, title, canDo}) =>
                canDo && completed.has(id)
                    ? [{lessonId: id, text: canDo, lessonTitle: title, href: lessonPath(course.id, slug)}]
                    : [],
            ),
        ),
    );
}
