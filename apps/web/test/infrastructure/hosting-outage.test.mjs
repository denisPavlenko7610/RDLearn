import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadContent} from '../../src/components/content-cache.ts';
import {loadVisits} from '../../src/infrastructure/analytics/visits.ts';
import {loadCloudUsage} from '../../src/infrastructure/hosting/cloud-usage.ts';

test('a Worker outage leaves lesson requests available and statistics absent', async t => {
    const lesson = '/api/v1/lessons/csharp-basic/sample';
    const requests = [];
    t.mock.method(globalThis, 'fetch', async url => {
        requests.push(url);
        if (url === lesson) return Response.json({title: 'Sample'});
        if (url === '/api/v1/visits') return new Response('Quota exhausted', {status: 429});
        throw new TypeError('Worker unavailable');
    });
    assert.deepEqual(await Promise.all([loadVisits(), loadCloudUsage(), loadContent(lesson)]), [
        null,
        null,
        {status: 'ready', content: {title: 'Sample'}},
    ]);
    assert.deepEqual(requests.sort(), ['/api/v1/cloud-usage', lesson, '/api/v1/visits']);
});
