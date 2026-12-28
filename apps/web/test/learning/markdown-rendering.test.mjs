import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import {LessonTableOfContents} from '../../src/learning/lessons/LessonTableOfContents.ts';
import {SafeMarkdown} from '../../src/learning/content/SafeMarkdown.ts';

function renderMarkdown(markdown) {
    return renderToStaticMarkup(React.createElement(SafeMarkdown, null, markdown));
}

test('does not render raw HTML or script content', () => {
    const html = renderMarkdown('<script>alert(1)</script><img src="x" onerror="alert(1)">');

    assert.doesNotMatch(html, /<script|<img|onerror|alert\(1\)/i);
});

test('rejects unsafe link protocols and preserves safe Markdown links', () => {
    const html = renderMarkdown('[unsafe](javascript:alert(1)) [safe](https://example.com)');

    assert.doesNotMatch(html, /href="javascript:/i);
    assert.match(html, /<a href="https:\/\/example\.com">safe<\/a>/);
});

test('continues rendering ordinary Markdown content', () => {
    const html = renderMarkdown('# Lesson\n\n**Important** text.');

    assert.match(html, /<h1 id="lesson">Lesson<\/h1>/);
    assert.match(html, /<strong>Important<\/strong> text\./);
});

test('highlights fenced code using its declared language', () => {
    const html = renderMarkdown('```csharp\npublic class Greeter { public string Name => "Ada"; }\n```');

    assert.match(html, /<code class="hljs language-csharp">/);
    assert.match(html, /<span class="hljs-keyword">public<\/span>/);
    assert.match(html, /<span class="hljs-string">&quot;Ada&quot;<\/span>/);
});

test('adds stable anchors to headings, including inline Markdown text', () => {
    const html = renderMarkdown('# C# Basics\n\n## Using **variables**\n\n## Привет, мир!');

    assert.match(html, /<h1 id="c-basics">C# Basics<\/h1>/);
    assert.match(html, /<h2 id="using-variables">Using <strong>variables<\/strong><\/h2>/);
    assert.match(html, /<h2 id="привет-мир">Привет, мир!<\/h2>/);
});

test('disambiguates repeated heading anchors without collisions', () => {
    const html = renderMarkdown('## Topic\n\n## Topic\n\n## Topic-1');

    assert.match(html, /<h2 id="topic">Topic<\/h2>/);
    assert.match(html, /<h2 id="topic-1">Topic<\/h2>/);
    assert.match(html, /<h2 id="topic-1-1">Topic-1<\/h2>/);
});

test('lesson table of contents links to rendered Markdown headings', () => {
    const markdown = '# Lesson\n\n## C# Basics\n\n### Use **variables**\n\n## Topic\n\n## Topic';
    const html = renderToStaticMarkup(React.createElement(LessonTableOfContents, {markdown}));

    assert.match(html, /<nav [^>]*aria-label="Содержание урока"[^>]*class="lesson-toc"/);
    assert.match(html, /<a href="#c-basics">C# Basics<\/a>/);
    assert.match(html, /<a href="#use-variables">Use variables<\/a>/);
    assert.match(html, /<a href="#topic-1">Topic<\/a>/);
    assert.doesNotMatch(html, /href="#lesson"/);
});

test('lesson table of contents is omitted when Markdown has no sections', () => {
    const html = renderToStaticMarkup(React.createElement(LessonTableOfContents, {markdown: 'Plain text.'}));

    assert.equal(html, '');
});

test('renders a Markdown table', () => {
    const html = renderMarkdown('| Type | Keeps |\n|---|---|\n| `DateOnly` | a day |');

    assert.match(html, /<table>/);
    assert.match(html, /<th>Type<\/th>/);
    assert.match(html, /<td><code>DateOnly<\/code><\/td>/);
});

test('keeps a single tilde as text', () => {
    assert.match(renderMarkdown('~5 and ~10'), /~5 and ~10/);
});
