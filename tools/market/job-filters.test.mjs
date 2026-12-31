import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {test} from 'node:test';
import {acceptsSlice, filters, matchesFilters} from './job-filters.mjs';
import snapshot from '../../apps/web/public/job-demand.json' with {type: 'json'};

test('all career tracks have multiple searches and Fullstack tracks include their technologies', async () => {
    const root = new URL('../../content/tracks/', import.meta.url);
    const titles = {};
    for (const name of await readdir(root)) {
        if (!name.endsWith('.json')) continue;
        const {id, title} = JSON.parse(await readFile(new URL(name, root), 'utf8'));
        if (id !== 'programming-start') titles[id] = title;
    }
    assert.deepEqual(Object.keys(filters).sort(), Object.keys(titles).sort());
    for (const [id, title] of Object.entries(titles)) {
        assert.ok(filters[id].length >= 2, id);
        assert.ok(filters[id].every(filter => !filter.role), id);
        if (/^Fullstack /i.test(title) && filters[id][0].technology) {
            assert.ok(title.includes(filters[id][0].technology), id);
        }
    }
    assert.deepEqual(filters['backend-dotnet'][0], {technology: '.NET'});
    assert.ok(filters['backend-dotnet'].some(filter => filter.query === 'C# .NET Developer'));
    assert.deepEqual(filters['python-developer'].map(filter => filter.query), [
        'Python Developer', 'Python Web Developer', 'Python Django Developer', 'Python FastAPI Developer',
    ]);
    assert.deepEqual(filters['data-engineer'][0], {query: 'Data Engineer'});
    assert.deepEqual(filters['fullstack-javascript'].map(filter => filter.query).filter(Boolean), [
        'Full Stack JavaScript Developer', 'React Developer', 'Vue Developer', 'Angular Developer',
        'Next.js Developer', 'Node.js Developer', 'NestJS Developer', 'TypeScript Developer',
        'Express.js Developer', 'Fastify Developer',
    ]);
    assert.ok(filters['java-developer'].some(filter => filter.query === 'Spring Boot Developer'));
    assert.ok(filters['php-developer'].some(filter => filter.query === 'Laravel Developer'));
    assert.deepEqual(filters['roblox-developer'], [
        {query: 'Roblox Developer'}, {query: 'Roblox Studio Developer'},
    ]);
    assert.deepEqual(filters['maui-developer'][0], {query: '.NET MAUI Developer'});
    assert.ok(filters['go-developer'].some(filter => filter.query === 'Go Backend Developer'));
    assert.ok(!filters['go-developer'].some(filter => filter.query === 'Go Developer'));
    assert.ok(filters['data-engineer'].some(filter => filter.query === 'Data Platform Engineer'));
    assert.ok(filters['software-architect'].some(filter => filter.query === 'Application Architect'));
    assert.ok(!filters['software-architect'].some(filter => filter.query === 'Solutions Architect'));
});

test('the snapshot identifies each search set and stores each result independently', () => {
    assert.ok(matchesFilters(snapshot.filters));
    assert.ok(!matchesFilters(undefined));
    const old = structuredClone(filters);
    old['backend-dotnet'][0].technology = 'C# .NET';
    assert.ok(!matchesFilters(old));
    for (const [id, candidates] of Object.entries(filters)) {
        const row = snapshot.directions[id];
        if (row === null) continue;
        assert.equal(row.searches.length, candidates.length, id);
        for (const [index, filter] of candidates.entries()) {
            const search = row.searches[index];
            assert.deepEqual(search.filter, filter, id);
            if (search.count === null) continue;
            assert.ok(acceptsSlice(filter, {filters_applied: filter, cite: search}), id);
        }
    }
});

test('reject role-limited results and missing technology or text filters', () => {
    const dotnet = filters['backend-dotnet'][0];
    const response = (filter, url) => ({filters_applied: filter, cite: {url: 'https://alion.io/jobs?' + url}});
    assert.ok(acceptsSlice(dotnet, response(dotnet, 'technology_ids_1=199')));
    assert.ok(!acceptsSlice(dotnet, response(dotnet, 'role_ids=3&role_leaf_ids=614&technology_ids_1=199')));
    assert.ok(!acceptsSlice(dotnet, response(dotnet, 'role_ids=3&technology_ids_1=199')));
    assert.ok(!acceptsSlice(dotnet, response(dotnet, 'role_ids=3&role_leaf_ids=614')));
    assert.ok(!acceptsSlice({query: 'Python Developer'}, {
        filters_applied: {query: 'Python Developer'}, cite: {url: 'https://alion.io/jobs?role_ids=3'},
    }));
    assert.ok(!acceptsSlice(filters['roblox-developer'][0], {
        filters_applied: {role: 'Games'}, cite: {url: 'https://alion.io/jobs/game-developer'},
    }));
});

test('accepts Alion filter descriptions only when every requested value matches', () => {
    const filter = {technology: '.NET'};
    const result = (applied, url = 'https://alion.io/jobs') => ({
        filters_applied: applied,
        cite: {url},
    });
    assert.ok(acceptsSlice(filter, result({
        technology: {input: '.NET', technologies_matched: 1},
    })));
    assert.ok(!acceptsSlice(filter, result({
        technology: {input: 'C'},
    })));
    assert.ok(!acceptsSlice(filter, result({technology: {input: '.NET'}, role: {input: 'Backend'}})));
    assert.ok(!acceptsSlice(filter, result({technology: {input: '.NET'}}, 'https://alion.io/jobs?role_ids=3')));
    assert.ok(acceptsSlice({query: 'AI Engineer'}, result({query: {input: 'AI Engineer'}})));
    assert.ok(!acceptsSlice({query: 'AI Engineer'}, result({query: {input: 'Python Developer'}})));
});
