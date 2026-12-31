import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {test} from 'node:test';
import {acceptsSlice, filters, matchesFilters} from './job-filters.mjs';
import snapshot from '../../apps/web/public/job-demand.json' with {type: 'json'};

test('all career tracks have a filter and Fullstack tracks count their technology across all roles', async () => {
    const root = new URL('../../content/tracks/', import.meta.url);
    const titles = {};
    for (const name of await readdir(root)) {
        if (!name.endsWith('.json')) continue;
        const {id, title} = JSON.parse(await readFile(new URL(name, root), 'utf8'));
        if (id !== 'programming-start') titles[id] = title;
    }
    assert.deepEqual(Object.keys(filters).sort(), Object.keys(titles).sort());
    for (const [id, title] of Object.entries(titles)) {
        if (!/^Fullstack /i.test(title)) continue;
        assert.deepEqual(Object.keys(filters[id]), ['technology'], id);
        assert.ok(title.includes(filters[id].technology), id);
    }
    for (const [id, technology] of Object.entries({
        'backend-dotnet': '.NET', 'fullstack-javascript': 'JavaScript', 'java-developer': 'Java',
        'go-developer': 'Go', 'php-developer': 'PHP', 'python-developer': 'Python',
    })) assert.deepEqual(filters[id], {technology});
    assert.deepEqual(filters['roblox-developer'], {role: 'Games', query: 'Roblox'});
    assert.deepEqual(filters['data-engineer'], {role: 'Data Engineer'});
});

test('the snapshot identifies its filters and never reuses a Backend count as a technology total', () => {
    assert.ok(matchesFilters(snapshot.filters));
    assert.ok(!matchesFilters(undefined));
    const old = structuredClone(filters);
    old['backend-dotnet'].role = 'Backend';
    assert.ok(!matchesFilters(old));
    for (const [id, filter] of Object.entries(filters)) {
        const row = snapshot.directions[id];
        if (row === null) continue;
        assert.ok(acceptsSlice(filter, {filters_applied: filter, cite: row}), id);
    }
});

test('reject role-limited technology totals and missing technology or text filters', () => {
    const dotnet = filters['backend-dotnet'];
    const response = url => ({filters_applied: dotnet, cite: {url: 'https://alion.io/jobs?' + url}});
    assert.ok(acceptsSlice(dotnet, response('technology_ids_1=199')));
    assert.ok(!acceptsSlice(dotnet, response('role_ids=3&role_leaf_ids=614&technology_ids_1=199')));
    assert.ok(!acceptsSlice(dotnet, response('role_ids=3&technology_ids_1=199')));
    assert.ok(!acceptsSlice(dotnet, response('role_ids=3&role_leaf_ids=614')));
    assert.ok(!acceptsSlice(filters['roblox-developer'], {
        filters_applied: {role: 'Games'}, cite: {url: 'https://alion.io/jobs/game-developer'},
    }));
});
