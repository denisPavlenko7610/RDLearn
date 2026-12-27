import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseProgressImport} from '../../src/infrastructure/progress/progress-import.ts';
import {buildShiftJournal} from '../../src/learning/progress/shift-journal.ts';

const course = {
    id: 'csharp-basic',
    title: 'C# Beginner',
    modules: [
        {
            id: 'module-one',
            title: 'Первый модуль',
            completion: {
                scene: [{action: 'Свет зажёгся.'}, {speaker: 'mira', mood: 'happy', text: 'Город снова работает.'}],
            },
            lessons: [
                {
                    id: 'lesson-one',
                    slug: 'lesson-one',
                    title: 'Первый урок',
                    after: {speaker: 'mira', mood: 'happy', text: 'Первый ответ уже в журнале.'},
                },
                {
                    id: 'lesson-two',
                    slug: 'lesson-two',
                    title: 'Второй урок',
                    after: {speaker: 'ren', mood: 'neutral', text: 'Эта реплика пока закрыта.'},
                },
            ],
        },
        {
            id: 'module-two',
            title: 'Скрытый модуль',
            completion: {scene: [{speaker: 'kai', mood: 'worried', text: 'Эта сцена ещё не открыта.'}]},
            lessons: [],
        },
    ],
};

test('shows unlocked module scenes and completed lesson lines without exposing future content', () => {
    const journal = buildShiftJournal(
        [course],
        [{lessonId: 'lesson-one', contentRevision: 1, lastOpenedAt: 100, completedAt: 200}],
        [{type: 'module-completed', objectId: 'module-one', occurredAt: 300}],
    );

    assert.deepEqual(journal.scenes, [
        {
            type: 'opened',
            courseTitle: 'C# Beginner',
            moduleTitle: 'Первый модуль',
            entries: course.modules[0].completion.scene,
        },
        {type: 'upcoming'},
    ]);
    assert.deepEqual(journal.lessons, [
        {
            courseTitle: 'C# Beginner',
            lessonTitle: 'Первый урок',
            after: course.modules[0].lessons[0].after,
        },
    ]);
    assert.equal('moduleTitle' in journal.scenes[1], false);
    assert.equal('entries' in journal.scenes[1], false);
});

test('does not show story content when story mode is disabled', () => {
    assert.deepEqual(buildShiftJournal([course], [], [], false), {scenes: [], lessons: []});
});

test('rebuilds the journal from completion records in an imported progress file', () => {
    const imported = parseProgressImport(
        JSON.stringify({
            schemaVersion: 1,
            exportedAt: '2026-12-27T12:00:00.000Z',
            records: {
                lessonProgress: [{lessonId: 'lesson-one', contentRevision: 1, lastOpenedAt: 100, completedAt: 200}],
                exerciseProgress: [],
                exerciseAttempts: [],
                drafts: [],
                bookmarks: [],
                settings: [],
                achievementEvents: [{type: 'module-completed', objectId: 'module-one', occurredAt: 300}],
                metadata: [],
                questionReviews: [],
                moduleChecks: [],
            },
        }),
    );

    const journal = buildShiftJournal([course], imported.records.lessonProgress, imported.records.achievementEvents);

    assert.equal(journal.scenes[0].type, 'opened');
    assert.equal(journal.lessons[0].after.text, 'Первый ответ уже в журнале.');
});
