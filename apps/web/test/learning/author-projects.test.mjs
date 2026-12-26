import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {authorProjects} from '../../src/learning/projects/author-projects.ts';
import {ProjectCards} from '../../src/components/ProjectCards.ts';

const render = projects => renderToStaticMarkup(createElement(ProjectCards, {projects}));

test('project catalog has unique ids and renders one card per project', () => {
    assert.equal(new Set(authorProjects.map(project => project.id)).size, authorProjects.length);
    const markup = render(authorProjects);
    assert.equal(markup.match(/<li /g).length, authorProjects.length);
    for (const {title} of authorProjects) assert.ok(markup.includes(`<h2>${title}</h2>`), title);
});

test('a card omits unknown details instead of showing empty elements', () => {
    const markup = render([{id: 'a', title: 'A', status: 'in-development'}]);
    assert.match(markup, /В разработке/);
    assert.doesNotMatch(markup, /<img|<a |<p>/);
});

test('a card shows confirmed details', () => {
    const markup = render([
        {
            id: 'a',
            title: 'A',
            status: 'released',
            description: 'Описание',
            platforms: ['Windows', 'Android'],
            href: 'https://example.com/a',
            image: {src: '/a.png', alt: 'Экран A'},
        },
    ]);
    assert.match(markup, /src="\/a\.png" alt="Экран A"/);
    assert.match(markup, /Платформы: Windows, Android/);
    assert.match(markup, /href="https:\/\/example\.com\/a"/);
    assert.doesNotMatch(markup, /В разработке/);
});
