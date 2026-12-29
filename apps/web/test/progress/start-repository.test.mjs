import assert from 'node:assert/strict';
import test from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {resetProgress} from '../../src/infrastructure/progress/progress-reset.ts';
import {mergeStartAnswers, StartRepository} from '../../src/infrastructure/progress/start-repository.ts';

test('start answers are added one by one and survive until a reset', async () => {
    const database = new ProgressDatabase('start-repository-test');
    const start = new StartRepository(database);
    try {
        assert.deepEqual(await start.read(), {});
        await Promise.all([start.save({experience: 'returning'}), start.save({minutes: 20})]);
        await start.save({done: true});
        const {updatedAt, ...answers} = await start.read();
        assert.deepEqual(answers, {experience: 'returning', minutes: 20, done: true});
        assert.ok(updatedAt > 0);

        await resetProgress(database, () => true);
        assert.deepEqual(await start.read(), {});
    } finally {
        await database.delete();
    }
});

test('a newer answer wins without erasing the others', () => {
    const phone = {language: 'python', experience: 'other-language', updatedAt: 1};
    const laptop = {done: true, updatedAt: 2};
    const merged = {...phone, ...laptop};
    assert.deepEqual(mergeStartAnswers(phone, laptop), merged);
    assert.deepEqual(mergeStartAnswers(laptop, phone), merged);
    assert.equal(mergeStartAnswers({language: 'go'}, phone).language, 'python');
});
