import assert from 'node:assert/strict';
import {test} from 'node:test';
import {noteActivity, takePauseOffer} from '../../src/learning/journey/study-pause.ts';

const minute = 60 * 1000;
const createStorage = () => {
    const values = new Map();
    return {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
};
/** Actions every minute from the start of the sitting. */
const study = (storage, from, to) => {
    for (let at = from; at <= to; at++) noteActivity(at * minute, storage);
};

test('a break is offered after 30 active minutes, not after 29, and only once', () => {
    const storage = createStorage();
    study(storage, 0, 29);
    assert.equal(takePauseOffer(false, 29 * minute, storage), false);
    assert.equal(takePauseOffer(false, 30 * minute, storage), true);
    assert.equal(takePauseOffer(true, 31 * minute, storage), false);
});

test('a finished module offers a break at once', () => {
    assert.equal(takePauseOffer(true, 0, createStorage()), true);
});

test('silence is not studying and a long break starts a new sitting', () => {
    const storage = createStorage();
    study(storage, 0, 20);
    study(storage, 40, 45);
    assert.equal(takePauseOffer(false, 45 * minute, storage), false);

    assert.equal(takePauseOffer(true, 46 * minute, storage), true);
    assert.equal(takePauseOffer(true, 100 * minute, storage), true);
});
