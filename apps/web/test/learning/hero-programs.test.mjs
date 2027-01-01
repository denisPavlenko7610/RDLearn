import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildHeroPrograms} from '../../src/learning/progress/hero-programs.ts';

const exercise = (id, programId, language, requestedBy = 'mira', revision = 2) => ({
    id,
    title: 'Проверить заказ',
    revision,
    language,
    difficulty: 'easy',
    requestedBy,
    programId,
});

const course = (id, exercises) => ({
    id,
    title: id,
    modules: [
        {
            id: 'module',
            title: 'Модуль',
            lessons: [{id: 'lesson', slug: 'lesson', title: 'Урок', exercises}],
        },
    ],
});

const completed = exerciseId => ({
    exerciseId,
    contentRevision: 2,
    completedRevision: 2,
    completedAt: 10,
    completionSource: 'checked',
    attempts: 1,
    solutionViewed: false,
});

test('groups currently solved hero programs by character and language', () => {
    const courses = [
        course('csharp-basic', [exercise('cs-one', 'repair-bill', 'csharp')]),
        course('python-basic', [exercise('py-one', 'repair-bill', 'python')]),
        course('python-other', [
            exercise('py-stale', 'old-program', 'python', 'ren', 3),
            exercise('py-manual', 'manual-program', 'python', 'ren'),
            exercise('py-not-done', 'unfinished-program', 'python', 'ren'),
        ]),
    ];
    const progress = [
        completed('cs-one'),
        completed('py-one'),
        {...completed('py-stale'), completedRevision: 1},
        {...completed('py-manual'), completionSource: 'manual'},
    ];

    assert.deepEqual(buildHeroPrograms(courses, progress, true), [
        {
            speaker: 'mira',
            programs: [{id: 'repair-bill', title: 'Проверить заказ', languages: ['csharp', 'python']}],
        },
    ]);
});

test('does not return hero programs when the story is disabled', () => {
    const courses = [course('csharp-basic', [exercise('cs-one', 'repair-bill', 'csharp')])];

    assert.deepEqual(buildHeroPrograms(courses, [completed('cs-one')], false), []);
});
