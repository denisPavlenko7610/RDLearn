import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {LessonPlaceRepository} from '../../src/infrastructure/progress/lesson-place-repository.ts';
import {exercisesStepId, findStepIndex, getLessonSteps} from '../../src/learning/lessons/lesson-steps.ts';
import {readWholeLesson, saveWholeLesson} from '../../src/learning/lessons/lesson-view.ts';
import {SafeMarkdown} from '../../src/learning/content/SafeMarkdown.ts';

const lesson = [
    '# Lesson',
    'Intro.',
    '## First',
    '### Detail',
    '> ## Quoted',
    '```text\n## Not a heading\n```',
    '## First',
    'End.',
].join('\n\n');

test('every section is a step, the introduction joins the first one and exercises come last', () => {
    const steps = getLessonSteps(lesson);

    assert.deepEqual(steps, [
        {id: 'first', headingIds: ['lesson', 'first', 'detail', 'quoted']},
        {id: 'first-1', headingIds: ['first-1']},
        {id: exercisesStepId, headingIds: [exercisesStepId]},
    ]);
    assert.equal(findStepIndex(steps, 'detail'), 0);
    assert.equal(findStepIndex(steps, 'first-1'), 1);
    assert.equal(findStepIndex(steps, 'missing'), -1);
    assert.equal(getLessonSteps('# Only text').length, 1);
});

test('rendered sections match the steps and keep the introduction outside', () => {
    const html = renderToStaticMarkup(React.createElement(SafeMarkdown, {sections: true}, lesson));

    assert.deepEqual(
        [...html.matchAll(/<section data-step="([^"]+)">\s*<h2 id="([^"]+)" tabindex="-1">/gi)].map(match => [
            match[1],
            match[2],
        ]),
        [
            ['first', 'first'],
            ['first-1', 'first-1'],
        ],
    );
    assert.equal(html.match(/<section/g).length, 2);
    assert.ok(html.indexOf('Intro.') < html.indexOf('<section'));
    assert.doesNotMatch(renderToStaticMarkup(React.createElement(SafeMarkdown, null, lesson)), /<section|tabindex/);
});

test('the place is kept per lesson and survives reopening the database', async t => {
    const database = new ProgressDatabase(`rdlearn-place-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });
    const places = new LessonPlaceRepository(database);

    assert.equal(await places.get('one'), undefined);
    await places.save('one', 'first');
    await places.save('one', 'second');
    database.close();

    assert.equal(await new LessonPlaceRepository(reopened).get('one'), 'second');
    assert.equal(await new LessonPlaceRepository(reopened).get('two'), undefined);
});

test('lessons open by steps until the whole view is chosen, even without storage', () => {
    const values = new Map();
    const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
    assert.equal(readWholeLesson(storage), false);
    saveWholeLesson(true, storage);
    assert.equal(readWholeLesson(storage), true);
    saveWholeLesson(false, storage);
    assert.equal(readWholeLesson(storage), false);

    const broken = {
        getItem() {
            throw new Error('unavailable');
        },
        setItem() {
            throw new Error('unavailable');
        },
    };
    assert.equal(readWholeLesson(broken), false);
    assert.doesNotThrow(() => saveWholeLesson(true, broken));
});
