import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parsePagesUsage} from '../../src/infrastructure/hosting/pages-usage.ts';
import {messages} from '../../src/locales/index.ts';

const usage = {
    fileLimit: 20_000,
    projects: {
        web: {files: 939, bytes: 12_700_000},
        runner: {files: 168, bytes: 58_100_000},
    },
};

const withProject = (project, value) => ({
    ...usage,
    projects: {...usage.projects, [project]: value},
});

test('accepts metrics for both separately published Pages projects', () => {
    assert.deepEqual(parsePagesUsage(usage), usage);
});

test('rejects invalid release usage data', () => {
    assert.equal(parsePagesUsage(null), null);
    assert.equal(parsePagesUsage(withProject('runner', undefined)), null);
    assert.equal(parsePagesUsage(withProject('web', {files: -1, bytes: 12})), null);
    assert.equal(parsePagesUsage(withProject('web', {files: 1, bytes: Number.MAX_SAFE_INTEGER + 1})), null);
});

test('formats build sizes in the Russian locale dictionary', () => {
    assert.match(messages.progress.siteUsageProject('Сайт', 10, 20_000, 19_990, 1024 * 1024 * 1.5), /1,5 МиБ/);
});