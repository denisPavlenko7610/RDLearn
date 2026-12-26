import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {InfoSections} from '../../src/components/InfoSections.ts';
import {messages} from '../../src/locales/index.ts';

const render = sections => renderToStaticMarkup(createElement(InfoSections, {sections}));

test('service pages render every section with its heading and text', () => {
    for (const {sections} of [messages.about, messages.privacy, messages.licenses]) {
        const markup = render(sections);
        assert.equal(markup.match(/<section /g).length, sections.length);
        for (const {title, paragraphs} of sections) {
            assert.ok(markup.includes(`<h2>${title}</h2>`), title);
            assert.ok(paragraphs.length > 0, title);
        }
    }
});

test('privacy and licenses state the confirmed decisions', () => {
    assert.match(render(messages.privacy.sections), /Аналитики, рекламы и отслеживающих cookie в RDLearn нет/);
    assert.match(render(messages.licenses.sections), /все права защищены/);
    assert.doesNotMatch(JSON.stringify([messages.about, messages.privacy, messages.licenses]), /@|mailto:/);
});
