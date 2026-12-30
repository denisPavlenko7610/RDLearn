import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseAsk} from '../../src/learning/lessons/activities/ask.ts';

const source = `middle | mark
Зачем нужен
кэш?
---
Чтобы не считать дважды.

И чтобы отвечать быстрее.
+ Экономия
+ Срок жизни
- «Просто так быстрее»
? Когда кэш вреден? => Когда данные меняются чаще, чем их читают.
--- python
cache = {}
`;

test('an interview question keeps its answer, points, mistakes, next questions and code', () => {
    const ask = {
        level: 'middle',
        speaker: 'mark',
        question: 'Зачем нужен кэш?',
        answer: ['Чтобы не считать дважды.', 'И чтобы отвечать быстрее.'],
        points: ['Экономия', 'Срок жизни'],
        mistakes: ['«Просто так быстрее»'],
        next: [{question: 'Когда кэш вреден?', answer: 'Когда данные меняются чаще, чем их читают.'}],
        code: {language: 'python', source: 'cache = {}'},
    };
    assert.deepEqual(parseAsk(source), ask);
    assert.deepEqual(parseAsk(source.replaceAll('\n', '\r\n')), ask);
});

test('a question without a level, an answer or two points is refused', () => {
    assert.equal(parseAsk('expert\nВопрос?\n---\nОтвет\n+ а\n+ б\n'), null);
    assert.equal(parseAsk('junior | nobody\nВопрос?\n---\nОтвет\n+ а\n+ б\n'), null);
    assert.equal(parseAsk('junior\nВопрос?\n---\n+ а\n+ б\n'), null);
    assert.equal(parseAsk('junior\nВопрос?\n---\nОтвет\n+ а\n'), null);
    assert.equal(parseAsk('junior\nВопрос?\n---\nОтвет\n+ а\n+ б\n? И что?\n'), null);
});
