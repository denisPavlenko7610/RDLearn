import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {WhatsNewList} from '../../src/components/WhatsNewList.ts';
import {whatsNewItems as items} from '../../src/locales/ru-whats-new.ts';

test('Whats new keeps at most ten brief entries ordered newest first', () => {
    assert.ok(items.length > 0 && items.length <= 10, `items: ${items.length}`);

    for (const {date, text} of items) {
        assert.match(date, /^\d{4}-\d{2}-\d{2}$/, date);
        assert.equal(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), date, date);
        assert.equal(text, text.trim());
        assert.ok(text.length > 0 && text.length <= 160, `entry is not brief: ${text}`);
        assert.doesNotMatch(text, /\n/);
    }

    for (let index = 1; index < items.length; index++) {
        assert.ok(items[index - 1].date >= items[index].date, `dates out of order at ${index}`);
    }
});

test('WhatsNewList renders every entry with its date and text', () => {
    const markup = renderToStaticMarkup(createElement(WhatsNewList, {items}));

    assert.equal(markup.match(/<li /g).length, items.length);
    assert.equal(markup.match(/<time /g).length, items.length);
    for (const {date, text} of items) {
        assert.ok(markup.includes(`dateTime="${date}"`), date);
        assert.ok(markup.includes(`<p>${text}</p>`), text);
    }
});
