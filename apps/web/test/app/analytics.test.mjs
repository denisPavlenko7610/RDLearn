import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseAnalyticsConfig} from '../../src/infrastructure/analytics/analytics-config.ts';
import {analyticsConfig, readAnalyticsEnabled, saveAnalyticsEnabled, startAnalytics} from '../../src/infrastructure/analytics/analytics.ts';

const config = parseAnalyticsConfig('https://cloud.umami.is/script.js', 'test-website-id');

function memoryStorage() {
    const values = new Map();
    return {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
}

function fakeHost(overrides = {}) {
    const scripts = [];
    const sent = [];
    const host = {
        document: {
            createElement: () => ({
                attributes: {},
                setAttribute(name, value) {
                    this.attributes[name] = value;
                },
            }),
            head: {appendChild: script => scripts.push(script)},
        },
        // A real Location also carries these; none of them may leave the page.
        location: {hostname: 'rdlearn.pages.dev', pathname: '/practice/cs-ex-001', search: '?code=secret', hash: '#x'},
        doNotTrack: null,
        storage: memoryStorage(),
        tracker: () => ({track: payload => sent.push(payload)}),
        ...overrides,
    };
    return {host, scripts, sent};
}

test('there is no counter without both build variables', () => {
    assert.equal(analyticsConfig, null);
    assert.equal(parseAnalyticsConfig(undefined, 'id'), null);
    assert.equal(parseAnalyticsConfig('https://cloud.umami.is/script.js', ''), null);
    const {host, scripts} = fakeHost();
    startAnalytics(null, host);
    assert.equal(scripts.length, 0);
});

test('Umami Cloud receives data on its gateway, another instance on its own origin', () => {
    assert.equal(config.collectUrl, 'https://gateway.umami.is/api/send');
    assert.equal(
        parseAnalyticsConfig('https://stats.example.test/u.js', 'id').collectUrl,
        'https://stats.example.test/api/send',
    );
    for (const src of ['http://a.test/s.js', 'https://a.test/s.js?x=1', 'https://a.test/s.js;x', 'https://a.test']) {
        assert.throws(() => parseAnalyticsConfig(src, 'id'), /VITE_ANALYTICS_SRC/, src);
    }
    assert.throws(() => parseAnalyticsConfig('https://a.test/s.js', 'a b'), /VITE_ANALYTICS_ID/);
});

test('one page view carries only the path, without parameters or fragment', () => {
    const {host, scripts, sent} = fakeHost();
    startAnalytics(config, host);
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].attributes['data-auto-track'], 'false');
    assert.equal(scripts[0].attributes['data-host-url'], 'https://gateway.umami.is');
    scripts[0].onload();
    assert.deepEqual(sent, [{website: 'test-website-id', hostname: 'rdlearn.pages.dev', url: '/practice/cs-ex-001'}]);
});

test('Do Not Track and the switch stop the script', () => {
    const tracked = fakeHost({doNotTrack: '1'});
    startAnalytics(config, tracked.host);
    assert.equal(tracked.scripts.length, 0);

    const switchedOff = fakeHost();
    saveAnalyticsEnabled(false, switchedOff.host.storage);
    assert.equal(readAnalyticsEnabled(switchedOff.host.storage), false);
    startAnalytics(config, switchedOff.host);
    assert.equal(switchedOff.scripts.length, 0);
});

test('switching off while the script loads sends nothing', () => {
    const {host, scripts, sent} = fakeHost();
    startAnalytics(config, host);
    saveAnalyticsEnabled(false, host.storage);
    scripts[0].onload();
    assert.equal(sent.length, 0);
});

test('a blocked or broken tracker is silent', () => {
    for (const tracker of [
        () => undefined,
        () => ({
            track: () => {
                throw new Error('broken');
            },
        }),
        () => ({track: () => Promise.reject(new Error('offline'))}),
    ]) {
        const {host, scripts} = fakeHost({tracker});
        startAnalytics(config, host);
        assert.doesNotThrow(() => scripts[0].onload());
    }
});
