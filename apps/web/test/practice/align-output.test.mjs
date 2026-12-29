import assert from 'node:assert/strict';
import {test} from 'node:test';
import {alignOutput} from '../../src/practice/database/align-output.ts';

test('SQL columns stand under each other and lines keep their numbers', () => {
    assert.equal(
        alignOutput('id | name\n10 | Мира\n2 | Рен\n\nn\n1\n', 'sql'),
        'id | name\n10 | Мира\n2  | Рен\n\nn\n1\n',
    );
    assert.equal(alignOutput('a | b\nlong | row | with a mark', 'sql'), 'a    | b\nlong | row | with a mark');
});

test('output of other languages stays as printed', () => {
    assert.equal(alignOutput('a | b\nlong | c', 'python'), 'a | b\nlong | c');
});
