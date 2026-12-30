import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {LessonPlaceRepository} from '../../src/infrastructure/progress/lesson-place-repository.ts';
import {exercisesStepId, findHidden, findStepIndex, getLessonPlan} from '../../src/learning/lessons/lesson-steps.ts';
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

test('every section is a chapter, the introduction joins the first one and exercises come last', () => {
    const {steps, chapters} = getLessonPlan(lesson);

    assert.deepEqual(steps, [
        {id: 'first', headingIds: ['lesson', 'first', 'detail', 'quoted'], chapter: 0},
        {id: 'first-1', headingIds: ['first-1'], chapter: 1},
        {id: exercisesStepId, headingIds: [exercisesStepId], chapter: 2},
    ]);
    assert.deepEqual(chapters, [
        {id: 'first', title: 'First', first: 0, last: 0},
        {id: 'first-1', title: 'First', first: 1, last: 1},
        {id: exercisesStepId, first: 2, last: 2},
    ]);
    assert.equal(findStepIndex(steps, 'detail'), 0);
    assert.equal(findStepIndex(steps, 'first-1'), 1);
    assert.equal(findStepIndex(steps, 'missing'), -1);
    assert.equal(getLessonPlan('# Only text').steps.length, 1);
});

const words = count => Array.from({length: count}, (_, index) => `word${index}`).join(' ');
const longLesson = [
    '## Boxes',
    'A box keeps a value.',
    '```csharp run\nint a = 1;\n```',
    '```text output\n1\n```',
    'Now two boxes:',
    '- one\n- two',
    '```quiz\n? Which\n```',
    words(150),
    '### Names',
    words(150) + ' like these:',
    '- first\n- second',
    words(30),
    '```csharp run\nint b = 2;\n```',
    'It explains the example.',
    '```pairs\na = b\n```',
    '```quiz\n? Next\n```',
    'That is all.',
    '## Story',
    words(80),
    words(80),
].join('\n\n');

test('a step holds a text, its example, the explanation and one question', () => {
    const {steps, chapters} = getLessonPlan(longLesson);
    assert.deepEqual(
        steps.map(({id}) => id),
        ['boxes', 'boxes~2', 'boxes~3', 'boxes~4', 'boxes~5', 'story', exercisesStepId],
    );
    assert.deepEqual(chapters.map(({first, last}) => [first, last]), [[0, 4], [5, 5], [6, 6]]);
    // The place saved before the chapter was divided is its heading.
    assert.equal(findStepIndex(steps, 'boxes'), 0);
    assert.equal(findStepIndex(steps, 'names'), 2);
    // The chapter had more steps when the place was saved.
    assert.equal(findStepIndex(steps, 'boxes~9'), 4);

    const plan = {steps, chapters};
    assert.deepEqual([...findHidden(plan, 0, 1)], ['story', exercisesStepId, 'boxes~3', 'boxes~4', 'boxes~5']);
    assert.deepEqual([...findHidden(plan, 1, 5)], ['boxes', exercisesStepId]);
});

test('rendered steps match the plan and keep every block', () => {
    const html = renderToStaticMarkup(React.createElement(SafeMarkdown, {sections: true}, longLesson));
    const pieces = [...html.matchAll(/<div id="([^"]+)" data-piece="\1" tabindex="-1">([\s\S]*?)<\/div>/gi)];
    assert.deepEqual(
        pieces.map(match => match[1]),
        getLessonPlan(longLesson).steps.map(({id}) => id).filter(id => id.includes('~')),
    );
    const [first] = html.split('data-piece');
    assert.match(first, /A box keeps[\s\S]*Now two boxes:[\s\S]*<li>one<\/li>[\s\S]*Which/);
    assert.match(pieces.at(-2)[2], /It explains the example\.[\s\S]*a = b/);
    assert.match(pieces.at(-1)[2], /Next[\s\S]*That is all\./);
    assert.doesNotMatch(html, /data-piece="\d/);
    const plain = renderToStaticMarkup(React.createElement(SafeMarkdown, null, longLesson));
    assert.equal(html.replace(/<[^>]+>|\s/g, ''), plain.replace(/<[^>]+>|\s/g, ''));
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
