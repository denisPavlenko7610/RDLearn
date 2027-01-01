import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getLearningItems, isCurrent, personalItems} from '../../src/components/shell/navigation.ts';
import {knowledgeUrl, siteLinks} from '../../src/app/site-links.ts';

test('the common navigation covers learning, practice, search, knowledge, and progress', () => {
    const learning = getLearningItems('/learn/csharp-basic', '/knowledge');
    const knowledge = learning.find(item => item.href === '/knowledge');

    for (const href of ['/learn/csharp-basic', '/playground', '/search', '/knowledge']) {
        assert.ok(
            learning.some(item => item.href === href),
            `missing ${href}`,
        );
    }
    assert.ok(personalItems.some(item => item.href === '/progress'));
    assert.ok(knowledge);
    assert.equal(isCurrent(knowledge, '/knowledge/csharp-arrays'), true);
    assert.equal(isCurrent(knowledge, '/knowledgeable'), false);
});

test('knowledge is omitted while there is no public catalog and included when configured', () => {
    assert.equal(siteLinks.find(link => link.label === 'knowledge')?.href, knowledgeUrl);
    assert.equal(knowledgeUrl, '');
    assert.equal(
        getLearningItems('/learn/csharp-basic', knowledgeUrl).some(item => item.href === '/knowledge'),
        false,
    );
    assert.equal(
        getLearningItems('/learn/csharp-basic', '/knowledge').some(item => item.href === '/knowledge'),
        true,
    );
});
