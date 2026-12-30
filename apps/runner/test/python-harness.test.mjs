import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const harness = readFileSync(new URL('../src/workers/python-harness.py', import.meta.url), 'utf8');

/** Runs the programs one after another in one interpreter, as the worker does. */
function run(...programs) {
    const script = `${harness}
import json
max_length, max_lines = 1000, 20
print(json.dumps([run_in_new_folder(source, stdin) for source, stdin in json.loads(sys.stdin.read())]))`;
    const child = spawnSync('python', ['-I', '-X', 'utf8', '-c', script], {
        input: JSON.stringify(programs.map((program) => [program.source ?? program, program.stdin ?? ''])),
        encoding: 'utf8',
    });
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
}

test('captures output and reads the given input', () => {
    const [result] = run({source: 'print(int(input()) + 1)', stdin: '41\n'});
    assert.deepEqual([result.outcome, result.stdout], ['completed', '42\n']);
});

test('reports the line of a syntax error and of an exception', () => {
    const [syntax, crash] = run('x = 1\nprint(', 'x = 1\nx + "a"');
    assert.deepEqual([syntax.outcome, syntax.line], ['compile-error', 2]);
    assert.equal(crash.outcome, 'runtime-error');
    assert.match(crash.message, /File "main\.py", line 2/);
    assert.doesNotMatch(crash.message, /<string>/);
});

test('stops endless output and gives the next run clean builtins', () => {
    const results = run('while True: print(1)', 'print = None\nimport builtins\nbuiltins.print = None\nbuiltins.extra = 1', 'print("extra" in dir(__builtins__))');
    assert.equal(results[0].outcome, 'runtime-error');
    assert.equal(results[1].outcome, 'completed');
    assert.equal(results[2].stdout, 'False\n');
});

test('gives every run an empty folder', () => {
    const program = 'open("log.txt", "a").write("x")\nprint(open("log.txt").read())';
    assert.deepEqual(run(program, program).map(result => result.stdout), ['x\n', 'x\n']);
});
