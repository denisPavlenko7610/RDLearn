import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadCloudUsage, parseCloudUsage} from '../../src/infrastructure/hosting/cloud-usage.ts';

test('takes only whole counts, and a new database without a measured size', () => {
    const usage = {reads: 120, writes: 30, deletes: 0, bytes: null, asOf: Date.parse('2027-01-01T10:00:00Z')};
    assert.deepEqual(parseCloudUsage({...usage, extra: 1}), {...usage, stale: false});
    assert.equal(parseCloudUsage({...usage, bytes: 2048})?.bytes, 2048);
    for (const wrong of [
        null,
        [],
        {...usage, reads: -1},
        {...usage, writes: '30'},
        {...usage, bytes: undefined},
        {...usage, asOf: NaN},
    ]) {
        assert.equal(parseCloudUsage(wrong), null);
    }
});

test('keeps the source date when the Worker serves cached Firebase statistics', async t => {
    const usage = {reads: 120, writes: 30, deletes: 0, bytes: 2048, asOf: Date.parse('2027-01-01T10:00:00Z')};
    t.mock.method(globalThis, 'fetch', async () =>
        Response.json(usage, {headers: {'X-Statistics-Stale': 'true'}}),
    );

    assert.deepEqual(await loadCloudUsage(), {...usage, stale: true});
});
