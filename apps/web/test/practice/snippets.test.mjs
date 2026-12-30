import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findOpenSnippets, placeSnippet, toEditorTemplate} from '../../src/practice/editor/snippets.ts';

const exercise = (id, extra = {}) => ({id, title: id, revision: 2, language: 'csharp', difficulty: 'easy', ...extra});
const course = {
    modules: [
        {
            id: 'm1',
            title: 'Модуль',
            lessons: [
                {id: 'l1', slug: 'l1', title: 'Вывод', exercises: [exercise('1a'), exercise('1b')]},
                {
                    id: 'l2',
                    slug: 'l2',
                    title: 'Условия',
                    exercises: [exercise('2a'), exercise('2x', {optional: true})],
                },
            ],
        },
    ],
    snippets: [
        {id: 'output', title: 'Вывод', lessonId: 'l1', code: 'Console.WriteLine(${1:"текст"});'},
        {id: 'if', title: 'if', lessonId: 'l2', code: 'if (${1:условие})\n{\n}'},
        {id: 'unpublished', title: 'for', lessonId: 'l3', code: 'for (${1:;;}) { }'},
    ],
};
const solved = (exerciseId, completedRevision = 2) => ({
    exerciseId,
    contentRevision: completedRevision,
    attempts: 1,
    solutionViewed: false,
    completedAt: 1,
    completedRevision,
});
const failed = exerciseId => ({exerciseId, contentRevision: 2, attempts: 3, solutionViewed: true});
const open = (exercises, lessons = []) => findOpenSnippets(course, {exercises, lessons, drafts: []}).map(({id}) => id);

test('the block of a lesson stays hidden until its last required exercise is solved', () => {
    const opened = ['l1', 'l2'].map(lessonId => ({lessonId, contentRevision: 1, lastOpenedAt: 5}));
    assert.deepEqual(open([], opened), []);
    assert.deepEqual(open([solved('1a')], opened), []);
    assert.deepEqual(open([solved('1a'), failed('1b')], opened), []);
    assert.deepEqual(open([solved('1a'), solved('1b')], opened), ['output']);
});

test('lessons open their blocks independently and extra exercises do not matter', () => {
    assert.deepEqual(open([solved('2a')]), ['if']);
});

test('a new revision of a solved exercise does not take the block away', () => {
    assert.deepEqual(open([solved('1a', 1), solved('1b')]), ['output']);
});

test('a block gets lines of its own', () => {
    const code = 'if (${1:a})\n{\n}';
    assert.deepEqual(placeSnippet(code, '', ''), {template: code + '$0', atLineEnd: false});
    assert.deepEqual(placeSnippet(code, '    ', '  '), {template: code + '$0', atLineEnd: false});
    assert.deepEqual(placeSnippet(code, '  ', 'int b;'), {template: code + '$0\n', atLineEnd: false});
    assert.deepEqual(placeSnippet(code, 'int b;', ''), {template: '\n' + code + '$0', atLineEnd: true});
    assert.deepEqual(placeSnippet(code, 'int', ' b;'), {template: '\n' + code + '$0', atLineEnd: true});
    assert.deepEqual(placeSnippet(code, '{', ' '), {
        template: '\n    if (${1:a})\n    {\n    }$0',
        atLineEnd: true,
    });
});

test('a repeated place keeps its text in the template of the editor', () => {
    assert.equal(toEditorTemplate('for (int ${1:i} = 0; $1 < ${2:5}; $1++)$0'), 'for (int ${1:i} = 0; ${1:i} < ${2:5}; ${1:i}++)${}');
});
