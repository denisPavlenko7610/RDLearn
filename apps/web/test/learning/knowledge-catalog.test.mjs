import assert from 'node:assert/strict';
import {test} from 'node:test';
import {knowledgeMessages} from '../../src/locales/ru-knowledge.ts';
import {articleCategories, articleCategoryLabel, filterArticleSummaries} from '../../src/learning/knowledge/knowledge-catalog.ts';

const articles = [
    {
        id: 'kb-csharp-hashset',
        slug: 'csharp-hashset',
        title: 'Множество HashSet<T> в C#',
        description: 'Коллекция уникальных значений.',
        tags: ['csharp', 'collections'],
        aliases: ['HashSet C#', 'уникальные значения C#'],
    },
    {
        id: 'kb-csharp-conditions',
        slug: 'csharp-conditions',
        title: 'Условия в C#',
        description: 'Выбор ветви программы.',
        tags: ['csharp', 'syntax'],
        aliases: ['ветвление C#'],
    },
];

test('article categories come from public tags and have readable labels', () => {
    assert.deepEqual(articleCategories(articles, knowledgeMessages.tagLabels), [
        {id: 'collections', label: 'Коллекции'},
        {id: 'csharp', label: 'C#'},
        {id: 'syntax', label: 'Синтаксис'},
    ]);
    assert.equal(articleCategoryLabel('future-tag', knowledgeMessages.tagLabels), 'future tag');
});

test('article catalog filters by category, title, and aliases without case sensitivity', () => {
    assert.deepEqual(filterArticleSummaries(articles, 'collections', 'УНИКАЛЬНЫЕ'), [articles[0]]);
    assert.deepEqual(filterArticleSummaries(articles, 'syntax', 'условия'), [articles[1]]);
    assert.deepEqual(filterArticleSummaries(articles, 'collections', 'ветвление'), []);
});

test('clearing the query and category restores every article, and an empty catalog stays empty', () => {
    assert.deepEqual(filterArticleSummaries(articles, '', ''), articles);
    assert.deepEqual(articleCategories([], knowledgeMessages.tagLabels), []);
    assert.deepEqual(filterArticleSummaries([], '', ''), []);
});
