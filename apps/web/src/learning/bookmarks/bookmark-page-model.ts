import type {Bookmark} from '../../infrastructure/progress/database';
import {messages} from '../../locales/index.ts';
import {exercisePath, lessonPath, type CoursePackage} from '../content/preview-content.ts';
import type {ArticleSummary} from '../knowledge/knowledge-catalog.ts';

export interface BookmarkListItem {
    targetType: Bookmark['targetType'];
    targetId: string;
    createdAt: number;
    typeLabel: string;
    title: string;
    detail: string;
    href: string | null;
}

export function resolveBookmarkItems(
    bookmarks: readonly Bookmark[],
    courses: readonly CoursePackage[],
    articles: readonly ArticleSummary[] = [],
): BookmarkListItem[] {
    const lessons = new Map<
        string,
        {course: CoursePackage; lesson: CoursePackage['modules'][number]['lessons'][number]}
    >();
    const exercises = new Map<
        string,
        {
            course: CoursePackage;
            lesson: CoursePackage['modules'][number]['lessons'][number];
            exercise: CoursePackage['modules'][number]['lessons'][number]['exercises'][number];
        }
    >();
    const articlesById = new Map(articles.map(article => [article.id, article]));

    for (const course of courses) {
        for (const module of course.modules) {
            for (const lesson of module.lessons) {
                lessons.set(lesson.id, {course, lesson});
                for (const exercise of lesson.exercises) exercises.set(exercise.id, {course, lesson, exercise});
            }
        }
    }

    return [...bookmarks]
        .sort(
            (left, right) =>
                right.createdAt - left.createdAt ||
                left.targetType.localeCompare(right.targetType) ||
                left.targetId.localeCompare(right.targetId),
        )
        .map(bookmark => {
            if (bookmark.targetType === 'lesson') {
                const match = lessons.get(bookmark.targetId);
                return {
                    ...bookmark,
                    typeLabel: messages.bookmarks.typeLabels.lesson,
                    title: match?.lesson.title ?? messages.bookmarks.missingLesson,
                    detail: match?.course.title ?? messages.bookmarks.unpublished,
                    href: match ? lessonPath(match.course.id, match.lesson.slug) : null,
                };
            }
            if (bookmark.targetType === 'exercise') {
                const match = exercises.get(bookmark.targetId);
                return {
                    ...bookmark,
                    typeLabel: messages.bookmarks.typeLabels.exercise,
                    title: match?.exercise.title ?? messages.bookmarks.missingExercise,
                    detail: match ? `${match.course.title} · ${match.lesson.title}` : messages.bookmarks.unpublished,
                    href: match ? exercisePath(match.exercise) : null,
                };
            }

            const article = articlesById.get(bookmark.targetId);
            return article
                ? {
                      ...bookmark,
                      typeLabel: messages.bookmarks.typeLabels.article,
                      title: article.title,
                      detail: article.description,
                      href: '/knowledge/' + encodeURIComponent(article.slug),
                  }
                : {
                      ...bookmark,
                      typeLabel: messages.bookmarks.typeLabels.article,
                      title: messages.bookmarks.unavailableArticle,
                      detail: messages.bookmarks.articlesUnavailable,
                      href: null,
                  };
        });
}
