import assert from 'node:assert/strict';
import test from 'node:test';
import {currentModuleId, sceneOfModule} from '../../src/learning/story/scene.ts';

test('each later module of C# Basic has its own sky, the rest keep the sky of the theme', () => {
    assert.deepEqual(['awakening', 'control', 'data', 'objects', 'recovery'].map(sceneOfModule), [
        undefined,
        'ocean',
        'dusk',
        'ember',
        'sunrise',
    ]);
    assert.equal(sceneOfModule('py-first-steps'), undefined);
    assert.equal(sceneOfModule(undefined), undefined);
});

test('the course page takes the sky of the module the learner is in', () => {
    const map = states => states.map((state, index) => ({id: 'm' + index, state}));
    assert.equal(currentModuleId(map(['done', 'ahead', 'now'])), 'm2');
    assert.equal(currentModuleId(map(['known', 'ahead', 'ahead'])), 'm1');
    assert.equal(currentModuleId(map(['done', 'done', 'soon'])), 'm1');
    assert.equal(currentModuleId(map(['soon'])), undefined);
});
