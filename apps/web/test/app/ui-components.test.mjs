import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Button, TextInput} from '../../src/components/ui.ts';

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
    const styles = readFileSync(new URL('../../src/styles/index.css', import.meta.url), 'utf8');

    assert.match(styles, /button:focus-visible/);
    assert.match(styles, /input:focus-visible/);
    assert.match(styles, /select:focus-visible/);
    assert.match(styles, /button:disabled/);
    assert.match(styles, /\.ui-input:disabled/);
});

function parseColorTokens(css) {
    return Object.fromEntries(
        [...css.matchAll(/(--[\w-]+):\s*(#[\da-f]{3,8})/gi)].map(([, name, value]) => [name, value]),
    );
}

function relativeLuminance(color) {
    const hex = color.slice(1);
    const normalized = hex.length === 3 ? [...hex].map(channel => channel.repeat(2)).join('') : hex;
    const channels = normalized.match(/.{2}/g).map(channel => Number.parseInt(channel, 16) / 255);
    const linear = channels.map(channel => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));

    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
    const foregroundLuminance = relativeLuminance(foreground);
    const backgroundLuminance = relativeLuminance(background);
    const lighter = Math.max(foregroundLuminance, backgroundLuminance);
    const darker = Math.min(foregroundLuminance, backgroundLuminance);

    return (lighter + 0.05) / (darker + 0.05);
}

test('main theme text and action colors meet WCAG AA contrast', () => {
    const styles = readFileSync(new URL('../../src/styles/index.css', import.meta.url), 'utf8');
    const lightThemeStart = styles.indexOf(":root[data-theme='light']");
    const lightThemeEnd = styles.indexOf('* {', lightThemeStart);
    const darkTokens = parseColorTokens(styles.slice(0, lightThemeStart));
    const themes = [
        {
            name: 'dark',
            tokens: darkTokens,
            pairs: [
                ['--color-text-primary', '--color-surface'],
                ['--color-text-secondary', '--color-surface'],
                ['--color-text-navigation', '--color-surface'],
                ['--color-text-muted', '--color-surface'],
                ['--color-text-link', '--color-surface'],
                ['--color-text-description', '--color-surface'],
                ['--color-text-meta', '--color-surface'],
                ['--color-text-line-number', '--color-background-editor'],
                ['--color-text-editor-status', '--color-background-editor'],
                ['--color-text-duration', '--color-surface'],
                ['--color-text-footer', '--color-surface'],
                ['--color-on-accent', '--color-background-active-tab'],
                ['--color-on-accent', '--color-accent-violet-strong'],
                ['--color-on-accent', '--color-accent-blue'],
                ['--color-on-accent', '--color-accent-cyan'],
                ['--color-on-accent', '--color-primary-start'],
                ['--color-on-accent', '--color-primary-middle'],
                ['--color-on-accent', '--color-primary-end'],
                ['--color-on-accent', '--color-brand-start'],
                ['--color-on-accent', '--color-brand-end'],
            ],
        },
        {
            name: 'light',
            tokens: {
                ...darkTokens,
                ...parseColorTokens(styles.slice(lightThemeStart, lightThemeEnd)),
            },
            pairs: [
                ['--color-text-primary', '--color-surface'],
                ['--color-text-secondary', '--color-surface'],
                ['--color-text-navigation', '--color-surface'],
                ['--color-text-muted', '--color-surface'],
                ['--color-text-link', '--color-surface'],
                ['--color-text-description', '--color-surface'],
                ['--color-text-meta', '--color-surface'],
                ['--color-text-line-number', '--color-background-editor'],
                ['--color-text-editor-status', '--color-background-editor'],
                ['--color-text-duration', '--color-surface'],
                ['--color-text-footer', '--color-surface'],
                ['--color-on-accent', '--color-background-active-tab'],
                ['--color-on-accent', '--color-accent-violet-strong'],
                ['--color-on-accent', '--color-accent-blue'],
                ['--color-on-accent', '--color-accent-cyan'],
                ['--color-on-accent', '--color-primary-start'],
                ['--color-on-accent', '--color-primary-middle'],
                ['--color-on-accent', '--color-primary-end'],
                ['--color-on-accent', '--color-brand-start'],
                ['--color-on-accent', '--color-brand-end'],
            ],
        },
    ];

    for (const theme of themes) {
        for (const [foreground, background] of theme.pairs) {
            const ratio = contrastRatio(theme.tokens[foreground], theme.tokens[background]);

            assert.ok(ratio >= 4.5, `${theme.name}: ${foreground} on ${background} has contrast ${ratio.toFixed(2)}:1`);
        }
    }
});
