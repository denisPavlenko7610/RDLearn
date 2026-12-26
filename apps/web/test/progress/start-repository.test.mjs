import assert from 'node:assert/strict';
import test from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {resetProgress} from '../../src/infrastructure/progress/progress-reset.ts';
import {StartRepository} from '../../src/infrastructure/progress/start-repository.ts';

test('start answers are added one by one and survive until a reset', async () => {
    const database = new ProgressDatabase('start-repository-test');
    const start = new StartRepository(database);
    try {
        assert.deepEqual(await start.read(), {});
        await Promise.all([start.save({experience: 'returning'}), start.save({minutes: 20})]);
        await start.save({done: true});
        assert.deepEqual(await start.read(), {experience: 'returning', minutes: 20, done: true});

        await resetProgress(database, () => true);
        assert.deepEqual(await start.read(), {});
    } finally {
        await database.delete();
    }
});
