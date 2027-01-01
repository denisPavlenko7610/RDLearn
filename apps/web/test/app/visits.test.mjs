import assert from 'node:assert/strict';
import {test} from 'node:test';
import {countVisit, loadVisits, nextVisit} from '../../src/infrastructure/analytics/visits.ts';

function host(values = {}, extra = {}) {
    const sent = [];
    const storage = {
        getItem: key => values[key] ?? null,
        setItem: (key, value) => void (values[key] = value),
    };
    return {
        sent,
        values,
        storage,
        doNotTrack: null,
        today: '2026-12-01',
        send: async step => void sent.push(step),
        ...extra,
    };
}

test('one step a day, at the first, second and fifth day of a month', () => {
    let state = null;
    const steps = [];
    for (const day of ['01', '01', '02', '03', '04', '05', '06']) {
        const visit = nextVisit(state, `2026-12-${day}`);
        if (!visit) continue;
        state = visit.state;
        steps.push(visit.step);
    }
    assert.deepEqual(steps, ['new', 'few', null, null, 'many', null]);
    assert.equal(nextVisit(state, '2027-01-01').step, 'back');
});

test('the same browser is not counted twice a day', () => {
    const browser = host();
    countVisit(true, browser);
    countVisit(true, browser);
    assert.deepEqual(browser.sent, ['new']);
});

test('Do Not Track, the settings switch and a build without the counter send nothing', () => {
    const tracked = host({}, {doNotTrack: '1'});
    const switchedOff = host({'rdlearn.analytics': 'off'});
    const disabled = host();
    countVisit(true, tracked);
    countVisit(true, switchedOff);
    countVisit(false, disabled);
    assert.deepEqual([...tracked.sent, ...switchedOff.sent, ...disabled.sent], []);
});

test('shows the observation date from a stale cached response', async t => {
    const snapshot = {
        months: [{month: '2026-12', once: 4, few: 3, many: 2, returned: 1}],
        asOf: Date.parse('2027-01-01T10:00:00Z'),
    };
    t.mock.method(globalThis, 'fetch', async () =>
        Response.json(snapshot, {headers: {'X-Statistics-Stale': 'true'}}),
    );

    assert.deepEqual(await loadVisits(), {...snapshot, stale: true});
});
