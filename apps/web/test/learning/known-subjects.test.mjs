import assert from 'node:assert/strict';
import test from 'node:test';
import {findKnownSubjects, hasOpenQuestions} from '../../src/learning/known-subjects.ts';
import {comparableWith, findMissingVersions, parseCompare} from '../../src/learning/lessons/activities/compare.ts';

test('a framework is compared only with its own group', () => {
    assert.deepEqual(comparableWith('react'), ['angular', 'vue']);
    const comparison = parseCompare('godot', 'func _ready():\n    pass\n=== unity\nvoid Start() { }\n> Имя другое.\n');
    assert.deepEqual(findMissingVersions(comparison), ['unreal', 'roblox']);
    assert.equal(parseCompare('godot', 'pass\n=== csharp\n;\n> Язык не платформа.\n'), null);
});

test('known subjects come from the language or from the list of technologies', () => {
    const answers = {language: 'python', experience: 'other-language', technologies: ['unity', 'react', 'gone']};
    assert.deepEqual(findKnownSubjects(answers, comparableWith('csharp')), ['python']);
    assert.deepEqual(findKnownSubjects(answers, comparableWith('python')), []);
    assert.deepEqual(findKnownSubjects(answers, comparableWith('godot')), ['unity']);
    assert.equal(findKnownSubjects({}, comparableWith('godot')), undefined);
    assert.equal(findKnownSubjects({language: 'go'}, comparableWith('godot')), undefined);
    assert.deepEqual(findKnownSubjects({experience: 'new'}, comparableWith('csharp')), []);
});

test('the questions are open until a language and technologies are answered', () => {
    assert.equal(hasOpenQuestions({}), true);
    assert.equal(hasOpenQuestions({language: 'go'}), true);
    assert.equal(hasOpenQuestions({language: 'go', technologies: []}), false);
    assert.equal(hasOpenQuestions({language: 'none', experience: 'new'}), false);
    assert.equal(hasOpenQuestions({experience: 'returning'}), true);
});
