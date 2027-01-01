import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generateAssets} from '../../../../tools/content/preview-manifest.ts';
import {filterSearchItems, parseSearchIndex, searchContent} from '../../src/learning/search/search-model.ts';

import {loadSearchCatalog} from '../../src/learning/search/search-catalog.ts';

const items = [
    {type: 'lesson', id: 'list-exact', title: 'List', text: 'Коллекции C#', url: '/lesson/list'},
    {
        type: 'lesson',
        id: 'list-prefix',
        title: 'List<T> и списки',
        text: 'Обобщённые коллекции',
        url: '/lesson/list-generic',
    },
    {
        type: 'article',
        id: 'list-alias',
        title: 'Обобщённый список',
        aliases: ['List<T>'],
        text: 'Методы списка',
        url: '/knowledge/list',
    },
    {
        type: 'exercise',
        id: 'list-text',
        title: 'Порядок элементов',
        text: 'Применить List<T> на практике',
        url: '/practice/list',
    },
    {
        type: 'lesson',
        id: 'division-phrase',
        title: 'Проверка среднего',
        text: 'Ошибка деления на ноль',
        url: '/lesson/division',
    },
    {
        type: 'lesson',
        id: 'division-separate',
        title: 'Проверка деления',
        text: 'Ошибка отмечена до деления',
        url: '/lesson/division-check',
    },
];

test('ranks exact titles, title prefixes, aliases, and text in that order', () => {
    assert.deepEqual(
        searchContent(items, 'LIST<T>').map(({id}) => id),
        ['list-prefix', 'list-alias', 'list-text'],
    );
    assert.deepEqual(
        searchContent(items, ' List ').map(({id}) => id),
        ['list-exact', 'list-prefix', 'list-alias', 'list-text'],
    );
});

test('matches every word in a case-insensitive query and ignores blank queries', () => {
    assert.deepEqual(
        searchContent(items, 'c# коллекции').map(({id}) => id),
        ['list-exact'],
    );
    assert.deepEqual(searchContent(items, '   '), []);
    assert.deepEqual(
        searchContent(items, 'ошибка деления').map(({id}) => id),
        ['division-phrase', 'division-separate'],
    );
});

test('rejects malformed or unsafe search index entries', () => {
    assert.throws(() => parseSearchIndex({schemaVersion: 2, items: []}));
    assert.throws(() => parseSearchIndex({schemaVersion: 1, items: [{...items[0], url: '//outside.example'}]}));
});

test('filters by type, programming language, and verified version together', () => {
    const filterableItems = [
        {
            type: 'course',
            id: 'course-csharp',
            title: 'C#',
            text: '',
            url: '/course/csharp',
            languages: ['csharp'],
        },
        {
            type: 'lesson',
            id: 'lesson-python',
            title: 'Python',
            text: '',
            url: '/lesson/python',
            language: 'python',
        },
        {
            type: 'article',
            id: 'article-dotnet-11',
            title: 'HashSet',
            text: '',
            url: '/knowledge/hashset',
            language: 'csharp',
            version: '.NET 11',
        },
        {
            type: 'article',
            id: 'article-dotnet-10',
            title: 'HashSet legacy',
            text: '',
            url: '/knowledge/hashset-legacy',
            language: 'csharp',
            version: '.NET 10',
        },
    ];

    assert.deepEqual(
        filterSearchItems(filterableItems, {
            type: 'article',
            language: 'csharp',
            version: '.NET 11',
        }).map(({id}) => id),
        ['article-dotnet-11'],
    );
    assert.deepEqual(
        filterSearchItems(filterableItems, {language: 'python'}).map(({id}) => id),
        ['lesson-python'],
    );
    assert.deepEqual(
        filterSearchItems(filterableItems, {language: 'csharp'}).map(({id}) => id),
        ['course-csharp', 'article-dotnet-11', 'article-dotnet-10'],
    );
    assert.deepEqual(filterSearchItems(filterableItems, {version: '.NET 12'}), []);
});

test('the public index returns relevant material for the documented search examples without drafts', async () => {
    const assets = generateAssets();
    const catalog = await loadSearchCatalog(async path => JSON.parse(assets.get(path.slice(1))));
    const index = {items: await catalog.withText(catalog.items, {})};
    assert.equal(catalog.needsText(index.items, {}), false);
    assert.deepEqual(
        index.items.map(item => item.id),
        catalog.items.map(item => item.id),
    );
    const articles = JSON.parse(assets.get('content/articles.json')).articles;
    const indexedArticleIds = index.items.filter(({type}) => type === 'article').map(({id}) => id);
    assert.deepEqual(
        indexedArticleIds,
        articles.map(({id}) => id),
    );
    assert.deepEqual(index.items.find(({id}) => id === 'csharp-basic').languages, ['csharp']);
    assert.equal(index.items.find(({id}) => id === 'cs-lesson-001').language, 'csharp');
    assert.equal(index.items.find(({id}) => id === 'cs-ex-001').language, 'csharp');

    const expectedFirstPage = {
        массив: 'cs-lesson-010',
        List: 'jun-lesson-012',
        цикл: 'cs-lesson-008',
        'ошибка деления': 'cs-lesson-004',
        foreach: 'cs-lesson-008',
    };
    for (const [query, expectedId] of Object.entries(expectedFirstPage)) {
        assert.ok(
            searchContent(index.items, query)
                .slice(0, 3)
                .some(({id}) => id === expectedId),
            `expected ${expectedId} in the first three results for ${query}`,
        );
    }
});

test('search fetches only matching parts, reuses successful downloads and retries incomplete ones', async () => {
    const a = 'a'.repeat(20);
    const b = 'b'.repeat(20);
    const headers = [
        {...items[0], part: a},
        {...items[0], type: 'article', id: 'other', part: b},
    ];
    const requests = [];
    const catalog = await loadSearchCatalog(async path => {
        if (path === '/content/search-index.json') return {schemaVersion: 2, items: headers};
        requests.push(path);
        if (path === `/content/search/${a}.json`) return {'lesson:list-exact': 'needle'};
        assert.equal(path, `/content/search/${b}.json`);
        return requests.length === 2 ? {} : {'article:other': 'needle'};
    });
    assert.deepEqual(requests, []);
    assert.deepEqual(searchContent(catalog.items, 'needle'), []);
    const partial = await catalog.withText(catalog.items, {type: 'lesson'});
    assert.equal(requests.length, 1);
    assert.equal(catalog.needsText(partial, {type: 'lesson'}), false);
    assert.equal(searchContent(partial, 'needle').length, 1);
    await assert.rejects(catalog.withText(partial, {}), /Incomplete/);
    const complete = await catalog.withText(catalog.items, {});
    assert.equal(searchContent(complete, 'needle').length, 2);
    assert.equal(requests.length, 3);
});

test('search rejects invalid part paths and accepts old static indexes', async () => {
    await assert.rejects(loadSearchCatalog(async () => ({schemaVersion: 2, items: [{...items[0], part: '../x'}]})));
    const old = await loadSearchCatalog(async () => ({schemaVersion: 1, items}));
    assert.equal(old.needsText(old.items, {}), false);
    assert.deepEqual(old.items, items);
});
