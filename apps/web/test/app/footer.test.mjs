import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Footer} from '../../src/components/shell/Footer.ts';
import {siteLinks, supportUrl} from '../../src/app/site-links.ts';

const render = links => renderToStaticMarkup(createElement(Footer, {links}));

test('Footer shows only links that have an address', () => {
    const markup = render([
        {label: 'learning', href: '/learn'},
        {label: 'youtube', href: ''},
        {label: 'discord', href: '  '},
    ]);

    assert.match(markup, /href="\/learn">Все курсы</);
    assert.equal(markup.match(/<a /g).length, 1);
    assert.doesNotMatch(markup, /YouTube|Discord/);
});

test('Footer is omitted when no link is filled', () => {
    assert.equal(render([{label: 'about', href: ''}]), '');
});

test('configured links point only to existing routes or HTTPS addresses', () => {
    for (const {label, href} of siteLinks) {
        assert.ok(
            [
                '',
                '/learn',
                '/playground',
                '/knowledge',
                '/projects',
                '/about',
                '/support',
                '/privacy',
                '/licenses',
                '/whats-new',
            ].includes(href) || href.startsWith('https://'),
            `${label}: ${href}`,
        );
    }
});

test('default footer links to the «Что нового» page', () => {
    const markup = renderToStaticMarkup(createElement(Footer));
    assert.match(markup, /href="\/whats-new">Что нового<\/a>/);
});

test('default footer hides the knowledge link while the public article catalog is empty', () => {
    const markup = renderToStaticMarkup(createElement(Footer));
    assert.equal(siteLinks.find(link => link.label === 'knowledge').href, '');
    assert.doesNotMatch(markup, /href="\/knowledge"/);
});

test('support is linked only with a Donatello page address', () => {
    assert.match(supportUrl, /^(https:\/\/donatello\.to\/[\w.-]+)?$/);
    assert.equal(siteLinks.find(link => link.label === 'support').href, supportUrl ? '/support' : '');
});
