import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseCloudUsage} from '../../src/infrastructure/hosting/cloud-usage.ts';

test('takes only whole counts, and a new database without a measured size', () => {
    const usage = {reads: 120, writes: 30, deletes: 0, bytes: null};
    assert.deepEqual(parseCloudUsage({...usage, extra: 1}), usage);
    assert.equal(parseCloudUsage({...usage, bytes: 2048})?.bytes, 2048);
    for (const wrong of [null, [], {...usage, reads: -1}, {...usage, writes: '30'}, {...usage, bytes: undefined}]) {
        assert.equal(parseCloudUsage(wrong), null);
    }
});
