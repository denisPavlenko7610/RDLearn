import assert from 'node:assert/strict';
import test from 'node:test';
import {languageIds} from '../../src/learning/languages.ts';
import {findMissingLanguages, parseCompare} from '../../src/learning/lessons/activities/compare.ts';

const source = `int a = 1;
=== python
a = 1
> Без типа.
=== javascript typescript
let a = 1;
if (a === 1) {}
> Вместо типа
> стоит \`let\`.
`;

test('a comparison gives one version to every listed language', () => {
    const comparison = parseCompare('csharp', source);
    assert.equal(comparison.code, 'int a = 1;');
    assert.deepEqual(comparison.versions.python, {code: 'a = 1', note: 'Без типа.'});
    assert.equal(comparison.versions.typescript, comparison.versions.javascript);
    assert.deepEqual(comparison.versions.javascript, {
        code: 'let a = 1;\nif (a === 1) {}',
        note: 'Вместо типа стоит `let`.',
    });
    assert.deepEqual(parseCompare('csharp', source.replaceAll('\n', '\r\n')), comparison);
    const covered = ['python', 'javascript', 'typescript', 'csharp'];
    assert.deepEqual(
        findMissingLanguages(comparison),
        languageIds.filter(id => !covered.includes(id)),
    );
});

test('an incomplete or repeated part is rejected', () => {
    assert.equal(parseCompare(undefined, source), null);
    assert.equal(parseCompare('python', source), null);
    for (const [from, to] of [
        ['> Без типа.\n', ''],
        ['a = 1\n> Без', '> Без'],
        ['=== python', '=== basic'],
        ['typescript', 'python'],
        ['int a = 1;\n===', '==='],
    ]) {
        assert.equal(parseCompare('csharp', source.replace(from, to)), null, from);
    }
    assert.equal(parseCompare('csharp', 'int a = 1;\n'), null);
});
