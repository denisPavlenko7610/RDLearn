import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createDebouncedSave} from '../src/infrastructure/progress/debounced-save.ts';

test('debounces rapid edits and saves only the last value after the quiet period', () => {
    const timers = new Map();
    const saved = [];
    let nextHandle = 1;
    const debounced = createDebouncedSave(
        (value) => saved.push(value),
        500,
        (callback, delayMs) => {
            assert.equal(delayMs, 500);
            const handle = nextHandle++;
            timers.set(handle, callback);
            return handle;
        },
        (handle) => timers.delete(handle),
    );

    debounced.schedule('a');
    debounced.schedule('ab');
    debounced.schedule('abc');

    assert.deepEqual(saved, []);
    assert.equal(timers.size, 1);
    timers.get(3)();
    assert.deepEqual(saved, ['abc']);
});
