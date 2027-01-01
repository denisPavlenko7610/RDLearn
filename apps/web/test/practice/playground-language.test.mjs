import assert from 'node:assert/strict';
import test from 'node:test';
import {
    isPlaygroundLanguage,
    playgroundDraftId,
    playgroundLanguages,
    playgroundStarterCode,
    readPlaygroundLanguage,
} from '../../src/practice/playground-language.ts';

test('the playground provides starter code and isolated drafts for its supported languages', () => {
    assert.deepEqual(playgroundLanguages, ['csharp', 'python', 'lua', 'luau']);
    assert.match(playgroundStarterCode('csharp'), /Console\.WriteLine/);
    assert.match(playgroundStarterCode('python'), /print\(/);
    assert.match(playgroundStarterCode('lua'), /local name/);
    assert.match(playgroundStarterCode('luau'), /local name/);
    assert.equal(playgroundDraftId('csharp'), 'prototype-csharp-add');
    assert.equal(playgroundDraftId('python'), 'prototype-python');
    assert.notEqual(playgroundDraftId('lua'), playgroundDraftId('luau'));
});

test('a transferred example keeps its existing draft and gets distinct drafts for other languages', () => {
    assert.equal(playgroundDraftId('python', 'lesson-7', 'python'), 'lesson-example-lesson-7');
    assert.equal(playgroundDraftId('lua', 'lesson-7', 'python'), 'lesson-example-lesson-7@lua');
});

test('only the four playground languages are selectable, with a safe C# fallback', () => {
    assert.equal(isPlaygroundLanguage('luau'), true);
    assert.equal(isPlaygroundLanguage('javascript'), false);
    assert.equal(isPlaygroundLanguage('typescript'), false);
    assert.equal(readPlaygroundLanguage(), 'csharp');
});
