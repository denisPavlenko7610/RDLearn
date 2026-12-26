import assert from 'node:assert/strict';
import {test} from 'node:test';
import {explainRuntimeError} from '../../src/practice/runtime/runtime-error.ts';
import {messages} from '../../src/locales/index.ts';

const stderrOf = (type, message) =>
    `System.Reflection.TargetInvocationException: Arg_TargetInvocationException\n ---> ${type}: ${message}\n   at Program.<Main>$(String[] args)`;

for (const [type, explanation] of Object.entries(messages.practice.runtimeErrors)) {
    test(`explains ${type}`, () => {
        assert.equal(explainRuntimeError(stderrOf(`System.${type}`, `Arg_${type}, 12a`)), explanation);
    });
}

test('finds exceptions in nested namespaces', () => {
    assert.equal(
        explainRuntimeError(stderrOf('System.Collections.Generic.KeyNotFoundException', 'Arg_KeyNotFoundWithKey, nut')),
        messages.practice.runtimeErrors.KeyNotFoundException,
    );
});

test('explains running out of memory, which has a plain system message', () => {
    assert.equal(
        explainRuntimeError(stderrOf('System.OutOfMemoryException', 'Out of memory')),
        messages.practice.runtimeErrors.OutOfMemoryException,
    );
});

test('prefers the message the program wrote itself', () => {
    assert.match(
        explainRuntimeError(stderrOf('System.InvalidOperationException', 'Block 2 is damaged')),
        /Block 2 is damaged/,
    );
});

test('leaves unknown exceptions and other text unexplained', () => {
    assert.equal(explainRuntimeError(stderrOf('System.TimeoutException', 'Arg_TimeoutException')), null);
    assert.equal(explainRuntimeError('Worker failed'), null);
});
