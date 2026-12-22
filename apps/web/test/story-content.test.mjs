import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import {SafeMarkdown} from '../src/learning/SafeMarkdown.ts';
import {getVisibleLessonMarkdown} from '../src/learning/LessonBody.ts';
import {stripStorySections} from '../src/learning/story-content.ts';

const repositoryRoot = fileURLToPath(new URL('../../..', import.meta.url));
const lessonsDirectory = path.join(repositoryRoot, 'content', 'courses', 'csharp', 'basic');
const storySectionHeading = 'Архив Горизонта';
const storyLessonMarkdown = [
    '# Урок',
    '',
    '## Архив Горизонта',
    'Мира: проверь сигнал.',
    '',
    '## Теория',
    'Объяснение темы.',
    '',
    '## Практика 1 — сигнал',
    'Выведи READY.',
].join('\n');

test('strips only the story section and preserves theory and practice', () => {
    const markdown = [
        '# Lesson',
        '',
        '## Архив Горизонта',
        'Мира: проверь сигнал.',
        '',
        '## Теория',
        'Объяснение темы.',
        '',
        '## Практика',
        'Реши задачу.',
    ].join('\n');

    const result = stripStorySections(markdown, storySectionHeading);

    assert.doesNotMatch(result, /Архив Горизонта|Мира: проверь сигнал/);
    assert.match(result, /## Теория\nОбъяснение темы\./);
    assert.match(result, /## Практика\nРеши задачу\./);
});

test('does not remove story-like headings inside fenced code', () => {
    const markdown = '## Теория\n\n```md\n## Архив Горизонта\nпример\n```\n';

    assert.equal(stripStorySections(markdown, storySectionHeading), markdown);
});

test('lesson Markdown rendering hides the story and keeps theory and practice', () => {
    const markdown = getVisibleLessonMarkdown(storyLessonMarkdown, false, storySectionHeading);
    const html = renderToStaticMarkup(React.createElement(SafeMarkdown, null, markdown));

    assert.doesNotMatch(html, /Архив Горизонта|Мира: проверь сигнал/);
    assert.doesNotMatch(markdown, /Архив Горизонта/);
    assert.match(html, /<h2 id="теория">Теория<\/h2>/);
    assert.match(html, /Объяснение темы\./);
    assert.match(html, /Практика 1 — сигнал/);
    assert.match(html, /Выведи READY\./);
});

test('lesson rendering keeps story visible when story mode is enabled', () => {
    const markdown = getVisibleLessonMarkdown(storyLessonMarkdown, true, storySectionHeading);
    const html = renderToStaticMarkup(React.createElement(SafeMarkdown, null, markdown));

    assert.match(html, /Архив Горизонта/);
    assert.match(html, /Мира: проверь сигнал\./);
});

test('preserves actual lesson theory and practice while removing all story sections', async () => {
    const entries = await readdir(lessonsDirectory, {withFileTypes: true});
    let storySectionCount = 0;

    for (const entry of entries.filter(entry => entry.isDirectory())) {
        const lessonPath = path.join(lessonsDirectory, entry.name, 'lesson.md');
        const markdown = await readFile(lessonPath, 'utf8');
        const stripped = stripStorySections(markdown, storySectionHeading);

        if (/^## Архив Горизонта$/m.test(markdown)) storySectionCount += 1;

        assert.doesNotMatch(stripped, /^## Архив Горизонта$/m, entry.name);
        assert.match(stripped, /^## Теория$/m, entry.name);
        assert.match(stripped, /^## Практика/m, entry.name);
    }

    assert.equal(storySectionCount, 12);
});
