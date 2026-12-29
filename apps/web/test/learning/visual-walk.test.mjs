import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseWalk} from '../../src/learning/visual/walk.ts';

const code = 'FROM alpine\nRUN echo hi\n\nCMD ["sh"]\n';

test('reads a text and the lines each note speaks of', () => {
    assert.deepEqual(parseWalk(`${code}---\nThe base.\n> 1\nThe rest.\n> 2, 4\n`), {
        lines: ['FROM alpine', 'RUN echo hi', '', 'CMD ["sh"]'],
        parts: [
            {note: 'The base.', lines: [0]},
            {note: 'The rest.', lines: [1, 3]},
        ],
    });
    assert.deepEqual(parseWalk(`${code}---\nAll.\n> 1-4\nBase.\n> 1`).parts[0].lines, [0, 1, 2, 3]);
});

test('refuses lines that are not there and notes without lines', () => {
    for (const notes of ['A.\n> 1\nB.\n> 5', 'A.\n> 1\nB.\n> 3-2', 'A.\nB.\n> 1', 'A.\n> 1', '> 1\n> 2\nA.\n> 1'])
        assert.equal(parseWalk(`${code}---\n${notes}`), null, notes);
    assert.equal(parseWalk(code), null);
});
