import assert from 'node:assert/strict';
import {test} from 'node:test';
import {resolveBookmarkItems} from '../../src/learning/bookmarks/bookmark-page-model.ts';

const course = {
    id: 'csharp-basic',
    title: 'C# с нуля',
    schemaVersion: 1,
    description: 'Основы C#',
    availability: 'preview',
    modules: [
        {
            id: 'basics',
            title: 'Основы',
            lessons: [
                {
                    id: 'lesson-1',
                    slug: 'first-lesson',
                    title: 'Первый урок',
                    exercises: [
                        {
                            id: 'exercise-1',
                            title: 'Сумма чисел',
                            revision: 1,
                            language: 'csharp',
                            difficulty: 'easy',
                        },
                    ],
                },
            ],
        },
    ],
};

test('resolves saved lessons and exercises to published routes in newest-first order', () => {
    const items = resolveBookmarkItems(
        [
            {targetType: 'lesson', targetId: 'lesson-1', createdAt: 10},
            {targetType: 'exercise', targetId: 'exercise-1', createdAt: 20},
        ],
        [course],
    );

    assert.deepEqual(
        items.map(({targetType, title, detail, href}) => ({targetType, title, detail, href})),
        [
            {
                targetType: 'exercise',
                title: 'Сумма чисел',
                detail: 'C# с нуля · Первый урок',
                href: '/practice/exercise-1',
            },
            {
                targetType: 'lesson',
                title: 'Первый урок',
                detail: 'C# с нуля',
                href: '/learn/csharp-basic/first-lesson',
            },
        ],
    );
});

test('keeps unavailable and not-yet-supported bookmarks visible without broken links', () => {
    const items = resolveBookmarkItems(
        [
            {targetType: 'lesson', targetId: 'removed-lesson', createdAt: 30},
            {targetType: 'article', targetId: 'future-article', createdAt: 20},
            {targetType: 'exercise', targetId: 'removed-exercise', createdAt: 10},
        ],
        [course],
    );

    assert.deepEqual(
        items.map(({title, href}) => ({title, href})),
        [
            {title: 'Урок не найден', href: null},
            {title: 'Статья пока недоступна', href: null},
            {title: 'Задание не найдено', href: null},
        ],
    );
});

test('resolves a saved public article to its knowledge page', () => {
    const articles = [
        {
            id: 'kb-csharp-hashset',
            slug: 'csharp-hashset',
            title: 'Множество HashSet<T> в C#',
            description: 'Коллекция уникальных значений.',
            tags: ['csharp', 'collections'],
            aliases: ['HashSet C#'],
        },
    ];

    const [item] = resolveBookmarkItems(
        [{targetType: 'article', targetId: 'kb-csharp-hashset', createdAt: 30}],
        [],
        articles,
    );

    assert.deepEqual(
        {
            title: item.title,
            detail: item.detail,
            href: item.href,
        },
        {
            title: 'Множество HashSet<T> в C#',
            detail: 'Коллекция уникальных значений.',
            href: '/knowledge/csharp-hashset',
        },
    );
});
