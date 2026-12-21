import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findContinueLearningDestination} from '../src/learning/home-page-model.ts';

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
                {id: 'lesson-1', slug: 'first-lesson', title: 'Первый урок', exercises: []},
                {id: 'lesson-2', slug: 'second-lesson', title: 'Второй урок', exercises: []},
            ],
        },
    ],
};

test('continue learning chooses the most recently opened lesson that is still in the published course', () => {
    const destination = findContinueLearningDestination(
        [course],
        [
            {lessonId: 'lesson-1', contentRevision: 1, lastOpenedAt: 20},
            {lessonId: 'removed-lesson', contentRevision: 1, lastOpenedAt: 100},
            {lessonId: 'lesson-2', contentRevision: 1, lastOpenedAt: 40},
        ],
    );

    assert.deepEqual(destination, {
        href: '/learn/csharp-basic/second-lesson',
        courseTitle: 'C# с нуля',
        lessonTitle: 'Второй урок',
        resumed: true,
    });
});

test('continue learning starts with the first lesson when there is no matching history', () => {
    const destination = findContinueLearningDestination([course], []);

    assert.equal(destination?.href, '/learn/csharp-basic/first-lesson');
    assert.equal(destination?.resumed, false);
});

test('continue learning has no destination when no published lesson exists', () => {
    assert.equal(findContinueLearningDestination([], []), null);
});
