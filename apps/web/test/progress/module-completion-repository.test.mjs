import assert from 'node:assert/strict';
import test from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {ModuleCompletionRepository} from '../../src/infrastructure/progress/module-completion-repository.ts';

test('keeps the next trainee message in local settings and limits it to 200 characters', async () => {
    const database = new ProgressDatabase('module-completion-repository-test');
    const repository = new ModuleCompletionRepository(database);
    try {
        assert.equal(await repository.readNextTraineeMessage(), '');
        const message = 'x'.repeat(205);
        await repository.saveNextTraineeMessage(message);

        const reopened = new ProgressDatabase(database.name);
        try {
            assert.equal(await new ModuleCompletionRepository(reopened).readNextTraineeMessage(), 'x'.repeat(200));
            assert.equal((await reopened.settings.toArray()).length, 1);
        } finally {
            reopened.close();
        }
    } finally {
        await database.delete();
    }
});
