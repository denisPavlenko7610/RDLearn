import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findUnusableInput, replaceInputs} from '../src/workers/test-inputs.ts';

const energy = {from: 'int energy = 95;', to: 'int energy = 10;'};

test('replaces one line and keeps the rest of the program', () => {
    assert.equal(
        replaceInputs('// Режим\nint energy = 95;\nConsole.WriteLine(energy);', [energy]),
        '// Режим\nint energy = 10;\nConsole.WriteLine(energy);',
    );
    assert.equal(replaceInputs('int energy = 95;', []), 'int energy = 95;');
});

test('looks for every replacement in the original source', () => {
    const swap = [
        {from: 'a = 1;', to: 'a = 2;'},
        {from: 'b = 2;', to: 'b = 1;'},
        {from: 'c = 3;', to: 'a = 1; $& $1'},
    ];
    assert.equal(replaceInputs('b = 2; a = 1; c = 3;', swap), 'b = 1; a = 2; a = 1; $& $1');
});

test('reports text that is missing or repeated', () => {
    assert.equal(findUnusableInput('int energy = 95;', [energy]), undefined);
    assert.equal(findUnusableInput('int energy=95;', [energy]), energy.from);
    assert.equal(findUnusableInput('int energy = 95; // int energy = 95;', [energy]), energy.from);
});
