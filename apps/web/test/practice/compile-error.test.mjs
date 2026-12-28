import assert from 'node:assert/strict';
import {test} from 'node:test';
import {explainCompileError} from '../../src/practice/runtime/compile-error.ts';
import {messages} from '../../src/locales/index.ts';

const texts = messages.practice.compileErrors;

// Each message is what the C# runner reported for this code (Roslyn in WebAssembly, 2026-12-28).
const cases = [
    {
        id: 'CS0019',
        code: 'int x = 1;\nbool ok = true;\nConsole.WriteLine(x + ok);',
        message: "Operator '+' cannot be applied to operands of type 'int' and 'bool'",
        expected: texts.CS0019('+', 'int', 'bool'),
    },
    {
        id: 'CS0029',
        code: 'int age = "12";\nConsole.WriteLine(age);',
        message: "Cannot implicitly convert type 'string' to 'int'",
        expected: texts.CS0029('string', 'int'),
    },
    {
        id: 'CS0103',
        code: 'int score = 10;\nConsole.WriteLine(scroe);',
        message: "The name 'scroe' does not exist in the current context",
        expected: texts.CS0103('scroe'),
    },
    {
        id: 'CS0128',
        code: 'int count = 1;\nint count = 2;\nConsole.WriteLine(count);',
        message: "A local variable or function named 'count' is already defined in this scope",
        expected: texts.CS0128('count'),
    },
    {
        id: 'CS0165',
        code: 'int sum;\nfor (int i = 0; i < 3; i++) { sum += i; }',
        message: "Use of unassigned local variable 'sum'",
        expected: texts.CS0165('sum'),
    },
    {id: 'CS1002', code: 'Console.WriteLine("Привет")', message: '; expected', expected: texts.CS1002()},
    {
        id: 'CS1003',
        code: 'int score = 10\nConsole.WriteLine(score);',
        message: "Syntax error, ',' expected",
        expected: texts.CS1003(),
    },
    {id: 'CS1026', code: 'int x = 3;\nConsole.WriteLine(x;', message: ') expected', expected: texts.CS1026()},
    {
        id: 'CS1513',
        code: 'int x = 3;\nif (x > 1)\n{\n    Console.WriteLine(x);',
        message: '} expected',
        expected: texts.CS1513(),
    },
];

for (const {id, code, message, expected} of cases) {
    test(`explains ${id} of ${JSON.stringify(code)}`, () => {
        assert.equal(explainCompileError({id, message}), expected);
    });
}

test('has a case for every explained code', () => {
    assert.deepEqual(
        cases.map(item => item.id),
        Object.keys(texts).sort(),
    );
});

test('leaves other codes and unexpected messages unexplained', () => {
    assert.equal(explainCompileError({id: 'CS1003', message: "Syntax error, ']' expected"}), null);
    assert.equal(
        explainCompileError({id: 'CS0266', message: "Cannot implicitly convert type 'double' to 'int'."}),
        null,
    );
    assert.equal(explainCompileError({id: 'CS0103', message: 'CS0103_resource'}), null);
    assert.equal(explainCompileError({id: 'Python', message: 'invalid syntax'}), null);
});
