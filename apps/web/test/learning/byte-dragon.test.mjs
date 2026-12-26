import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getIdlePause, idleActions, pickIdleAction, selectBytePose} from '../../src/learning/story/byte-mood.ts';
import {applyMotion, readMotionEnabled, saveMotionEnabled} from '../../src/appearance/motion.ts';

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    };
}

test('Byte rejoices only at passed tests and supports after any failure', () => {
    assert.equal(selectBytePose('passed'), 'joy');
    for (const failure of ['failed-tests', 'compile-error', 'runtime-error', 'timeout']) {
        assert.equal(selectBytePose(failure), 'support', failure);
    }
    assert.equal(selectBytePose('hint'), 'hint');
});

test('Byte rests before the first event and when the result proves nothing', () => {
    for (const event of [undefined, 'success', 'cancelled', 'input-changed']) {
        assert.equal(selectBytePose(event), 'rest', event);
    }
});

test('every idle action can appear, but never twice in a row', () => {
    const names = Object.keys(idleActions);
    for (const previous of names) {
        const picked = names.slice(1).map((_, index) => pickIdleAction(previous, () => index / (names.length - 1)));
        assert.deepEqual(new Set(picked), new Set(names.filter(name => name !== previous)));
    }
    assert.ok(names.includes(pickIdleAction(null, () => 0.999)));
});

test('idle actions are rare and even rarer while the learner solves an exercise', () => {
    assert.equal(
        getIdlePause(false, () => 0),
        8_000,
    );
    assert.ok(getIdlePause(true, () => 0) > getIdlePause(false, () => 1));
});

test('motion is on by default, can be turned off and survives unavailable storage', () => {
    const storage = createStorage();
    assert.equal(readMotionEnabled(storage), true);
    saveMotionEnabled(false, storage);
    assert.equal(readMotionEnabled(storage), false);
    assert.equal(readMotionEnabled(createStorage({'rdlearn.motion': 'broken'})), true);

    const broken = {
        getItem() {
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        },
    };
    assert.equal(readMotionEnabled(broken), true);
    assert.doesNotThrow(() => saveMotionEnabled(false, broken));

    const root = {dataset: {}};
    applyMotion(false, root);
    assert.equal(root.dataset.motion, 'off');
});
