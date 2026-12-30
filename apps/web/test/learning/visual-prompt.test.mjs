import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parsePrompt} from '../../src/learning/visual/prompt.ts';

const parts = 'Goal | Count the total. | guesses | counts\nLimit | No packages. | adds one | adds none\n';

test('reads the task, the parts and the caption', () => {
    const picture = parsePrompt(`Fix the price.\n---\n${parts}> Say what is done.\n`);
    assert.equal(picture.task, 'Fix the price.');
    assert.deepEqual(picture.parts[1], {name: 'Limit', text: 'No packages.', without: 'adds one', with: 'adds none'});
    assert.equal(picture.caption, 'Say what is done.');
});

test('refuses a part without its outcomes, a lonely part and a missing caption', () => {
    assert.equal(parsePrompt(`Fix.\n---\n${parts}Extra | text | one\n> End.`), null);
    assert.equal(parsePrompt('Fix.\n---\nGoal | a | b | c\n> End.'), null);
    assert.equal(parsePrompt(`Fix.\n---\n${parts}`), null);
});
