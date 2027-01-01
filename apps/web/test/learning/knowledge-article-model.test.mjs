import assert from 'node:assert/strict';
import {test} from 'node:test';
import {articleBodyMarkdown, articleOutline} from '../../src/learning/knowledge/knowledge-article-model.ts';

test('builds a nested table of contents with the same stable anchors as rendered Markdown', () => {
    assert.deepEqual(articleOutline('# Статья\n\n## Начало\n\n### Подробности\n\n## Начало'), [
        {
            id: 'начало',
            text: 'Начало',
            depth: 2,
            children: [{id: 'подробности', text: 'Подробности', depth: 3, children: []}],
        },
        {id: 'начало-1', text: 'Начало', depth: 2, children: []},
    ]);
});

test('omits duplicated title, version, and source sections while preserving runnable examples', () => {
    const markdown = [
        '# Статья',
        '',
        'Вводный абзац.',
        '',
        '## Version',
        '',
        'Проверено для .NET 11.',
        '',
        '## Источники',
        '',
        '[Документация](https://example.com)',
        '',
        '## Пример',
        '',
        '```csharp run',
        'Console.WriteLine("ready");',
        '```',
    ].join('\n');

    const body = articleBodyMarkdown(markdown, 'Статья');
    assert.doesNotMatch(body, /# Статья|## Version|## Источники|Проверено для|Документация/);
    assert.match(body, /## Пример[\s\S]*```csharp run[\s\S]*Console\.WriteLine/);
    assert.deepEqual(
        articleOutline(body).map(({text}) => text),
        ['Пример'],
    );
});
