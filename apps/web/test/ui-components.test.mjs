import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Button, TextInput} from '../src/components/ui.ts';

test('Button uses a safe default type and preserves native disabled semantics', () => {
    const markup = renderToStaticMarkup(
        createElement(Button, {variant: 'primary', disabled: true, 'aria-label': 'Run'}),
    );

    assert.match(markup, /type="button"/);
    assert.match(markup, /class="button-primary"/);
    assert.match(markup, /disabled=""/);
    assert.match(markup, /aria-label="Run"/);
});

test('TextInput preserves its accessible name and disabled state', () => {
    const markup = renderToStaticMarkup(
        createElement(TextInput, {disabled: true, id: 'course-search', 'aria-label': 'Search courses'}),
    );

    assert.match(markup, /type="text"/);
    assert.match(markup, /class="ui-input"/);
    assert.match(markup, /disabled=""/);
    assert.match(markup, /aria-label="Search courses"/);
});

test('keyboard focus styles cover buttons and form controls', () => {
    const styles = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

    assert.match(styles, /button:focus-visible/);
    assert.match(styles, /input:focus-visible/);
    assert.match(styles, /select:focus-visible/);
    assert.match(styles, /button:disabled/);
    assert.match(styles, /\.ui-input:disabled/);
});
