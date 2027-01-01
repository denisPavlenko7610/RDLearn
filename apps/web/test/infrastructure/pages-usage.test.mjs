import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
    estimateAfterDoublingCourses,
    parsePagesUsage,
} from '../../src/infrastructure/hosting/pages-usage.ts';
import {messages} from '../../src/locales/index.ts';

const usage = {
    fileLimit: 20_000,
    projects: {
        web: {files: 939, courseFiles: 321, bytes: 12_700_000},
        runner: {files: 168, courseFiles: 0, bytes: 58_100_000},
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
    assert.equal(parsePagesUsage(withProject('web', {files: 1, courseFiles: 2, bytes: 12})), null);
    assert.equal(parsePagesUsage(withProject('web', {files: 1, courseFiles: -1, bytes: 12})), null);
    const unsafeForecast = withProject('web', {
        files: Number.MAX_SAFE_INTEGER,
        courseFiles: Number.MAX_SAFE_INTEGER,
        bytes: 12,
    });
    assert.equal(parsePagesUsage(unsafeForecast), null);
});

test('doubles only course files when estimating the next course set', () => {
    assert.equal(estimateAfterDoublingCourses(usage.projects.web), 1_260);
    assert.equal(estimateAfterDoublingCourses(usage.projects.runner), 168);
});

test('formats build sizes in the Russian locale dictionary', () => {
    assert.match(messages.progress.siteUsageProject('Сайт', 10, 20_000, 19_990, 1024 * 1024 * 1.5), /1,5 МиБ/);
    assert.match(messages.progress.siteUsageForecast('Сайт', 1_380, 20_000, true), /1\s*380.*18\s*620/);
    assert.match(messages.progress.siteUsageForecast('Runner', 88, 20_000, false), /курсовые файлы здесь не размещаются/);
    assert.match(messages.progress.siteUsageForecast('Сайт', 1, 20_000, true), /около 1 файл/);
    assert.match(messages.progress.siteUsageForecast('Сайт', 20_001, 20_000, true), /превышение — 1 файл/);
});