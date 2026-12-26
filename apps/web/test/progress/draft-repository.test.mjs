import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {DraftRepository} from '../../src/infrastructure/progress/draft-repository.ts';

test('restores the latest saved code by exercise ID after reopening the database', async t => {
    const database = new ProgressDatabase(`rdlearn-draft-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });

    const drafts = new DraftRepository(database);
    const exerciseId = 'cs-ex-001';
    assert.equal(await drafts.get(exerciseId), undefined);

    const first = await drafts.save(exerciseId, 1, 'return 40;', 1000);
    await drafts.save(exerciseId, 2, 'return 42;', 2000);
    assert.deepEqual(first, {exerciseId, contentRevision: 1, source: 'return 40;', updatedAt: 1000});
    database.close();

    const restoredDrafts = new DraftRepository(reopened);
    assert.deepEqual(await restoredDrafts.get(exerciseId), {
        exerciseId,
        contentRevision: 2,
        source: 'return 42;',
        updatedAt: 2000,
    });
    assert.equal(await restoredDrafts.get('cs-ex-002'), undefined);
});

test('deletes only the requested exercise draft', async t => {
    const database = new ProgressDatabase(`rdlearn-draft-delete-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const drafts = new DraftRepository(database);
    await drafts.save('cs-ex-001', 1, 'return 1;', 1000);
    await drafts.save('cs-ex-002', 1, 'return 2;', 1000);

    await drafts.delete('cs-ex-001');

    assert.equal(await drafts.get('cs-ex-001'), undefined);
    assert.deepEqual(await drafts.get('cs-ex-002'), {
        exerciseId: 'cs-ex-002',
        contentRevision: 1,
        source: 'return 2;',
        updatedAt: 1000,
    });
});
