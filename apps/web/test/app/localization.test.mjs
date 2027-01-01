import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {runnerLanguages} from '../../../../packages/runner-protocol/languages.ts';
import {currentLocale, messages} from '../../src/locales/index.ts';
import {knowledgeMessages} from '../../src/locales/ru-knowledge.ts';
import {searchMessages} from '../../src/locales/ru-search.ts';

// A real runner language key so dictionary functions can look up its metadata.
const sampleArgument = Object.keys(runnerLanguages)[0];

const sourceDirectory = fileURLToPath(new URL('../../src', import.meta.url));

function collectSourceFiles(directory) {
    return readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? collectSourceFiles(path) : /\.(?:ts|tsx)$/.test(entry.name) ? [path] : [];
    });
}

function assertDictionaryValues(value, keyPath = 'messages') {
    if (Array.isArray(value)) {
        value.forEach((item, index) => assertDictionaryValues(item, `${keyPath}[${index}]`));
        return;
    }
    if (typeof value === 'object' && value !== null) {
        for (const [key, nestedValue] of Object.entries(value)) {
            assertDictionaryValues(nestedValue, `${keyPath}.${key}`);
        }
        return;
    }

    const text =
        typeof value === 'function'
            ? value(
                  ...Array.from({length: value.length}, (_, index) =>
                      keyPath === 'messages.practice.replayInputHistory' && index === 0 ? [] : sampleArgument,
                  ),
              )
            : value;
    assert.equal(typeof text, 'string', `${keyPath} must resolve to text`);
    assert.ok(text.trim().length > 0, `${keyPath} must not be empty`);
}

test('exposes a populated dictionary for the active locale', () => {
    assert.equal(currentLocale, 'ru-RU');
    assertDictionaryValues(messages);
    assertDictionaryValues(knowledgeMessages, 'knowledgeMessages');
    assertDictionaryValues(searchMessages, 'searchMessages');
});

test('links the progress data note to settings with complete informal copy', () => {
    assert.equal(
        `${messages.progress.dataNote} ${messages.progress.settingsPage}.`,
        'После входа через Google твой прогресс сохраняется и в облаке. Ты можешь удалить данные в настройках.',
    );

    const progressPage = readFileSync(
        fileURLToPath(new URL('../../src/learning/progress/ProgressPage.tsx', import.meta.url)),
        'utf8',
    );
    assert.match(progressPage, /<a href="\/settings">\{messages\.progress\.settingsPage\}<\/a>/);
});

test('keeps Russian UI copy in locale dictionaries rather than application source', () => {
    const sourceFiles = collectSourceFiles(sourceDirectory).filter(
        // Notes of an algorithm are lesson text and stay next to the step that they explain.
        // The Russian stemmer's endings are language data, not UI copy.
        path =>
            relative(sourceDirectory, path) !== join('learning', 'search', 'search-model.ts') &&
            ![`locales${sep}`, join('learning', 'visual', 'algorithms', sep)].some(folder =>
                relative(sourceDirectory, path).startsWith(folder),
            ),
    );

    for (const path of sourceFiles) {
        const source = readFileSync(path, 'utf8');
        assert.doesNotMatch(source, /[А-Яа-яЁё]/, `${relative(sourceDirectory, path)} has hard-coded Russian copy`);
    }
});
