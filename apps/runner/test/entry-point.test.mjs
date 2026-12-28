import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isEntryPointNotStarted, withMainParameter} from '../src/workers/entry-point.ts';

const patched = 'params string[] __RDLearnargs';

test('gives a parameter to each parameterless Main, one per copy', () => {
    const source = '// Main()\nclass P { static void Main ( ) { } }';
    assert.deepEqual(withMainParameter(source), [
        `// Main(${patched})\nclass P { static void Main ( ) { } }`,
        `// Main()\nclass P { static void Main (${patched} ) { } }`,
    ]);
});

test('leaves a Main with parameters and other names alone', () => {
    assert.deepEqual(withMainParameter('static void Main(string[] args) { RunMain(); Main2(); }'), []);
});

test('tells our failed start from an exception of the program', () => {
    assert.ok(isEntryPointNotStarted('System.Reflection.TargetParameterCountException: Arg_ParmCnt\n   at x'));
    assert.ok(!isEntryPointNotStarted('System.Reflection.TargetInvocationException: x\n ---> System.Reflection.TargetParameterCountException'));
});
