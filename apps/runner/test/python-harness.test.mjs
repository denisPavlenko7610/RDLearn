import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const harness = ['python-loop.py', 'python-harness.py']
    .map(name => readFileSync(new URL(`../src/workers/${name}`, import.meta.url), 'utf8'))
    .join('\n');

/** Runs the programs one after another in one interpreter, as the worker does. */
function run(...programs) {
    const script = `${harness}
import json
max_length, max_lines = 1000, 20
print(json.dumps([run_in_new_folder(source, stdin) for source, stdin in json.loads(sys.stdin.read())]))`;
    const interpreter = process.env.RDLEARN_PYTHON ?? (process.platform === 'win32' ? 'py' : 'python');
    const launcherArgs = process.platform === 'win32' && !process.env.RDLEARN_PYTHON ? ['-3.14'] : [];
    const child = spawnSync(interpreter, [...launcherArgs, '-I', '-X', 'utf8', '-c', script], {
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

test('gives every run an empty folder and fresh modules and loggers', () => {
    const files = 'open("log.txt", "a").write("x")\nprint(open("log.txt").read())';
    const modules = value => `import sys\nopen("report.py", "w").write("print(${value})")\nsys.path.insert(0, ".")\nimport report\nprint(len(sys.path))`;
    const loggers = 'import logging\nlog = logging.getLogger("a")\nprint(len(log.handlers))\nlog.addHandler(logging.NullHandler())';
    const [first, second, one, two, before, after] = run(files, files, modules(1), modules(2), loggers, loggers).map(result => result.stdout);
    assert.deepEqual([first, second], ['x\n', 'x\n']);
    assert.equal(two, one.replace('1', '2'));
    assert.deepEqual([before, after], ['0\n', '0\n']);
});

test('runs asyncio without waiting and shows the usual seconds', () => {
    const program = `
import asyncio, time
async def poll(name, seconds):
    await asyncio.sleep(seconds)
    print(name)
    return name
async def main():
    start = time.perf_counter()
    print(await asyncio.gather(poll("A", 300), poll("B", 100)), round(time.perf_counter() - start))
    try:
        await asyncio.wait_for(asyncio.sleep(900), 60)
    except TimeoutError:
        print("timeout", round(time.perf_counter() - start))
    print(await asyncio.to_thread(lambda: "work"))
    async with asyncio.TaskGroup() as group:
        group.create_task(poll("C", 2))
        group.create_task(poll("D", 1))
asyncio.run(main())`;
    const deadlock = 'import asyncio\nasync def main():\n    await asyncio.Event().wait()\nasyncio.run(main())';
    const [first, stuck] = run(program, deadlock);
    assert.equal(first.stdout, "B\nA\n['A', 'B'] 300\ntimeout 360\nwork\nD\nC\n", first.message);
    assert.equal(stuck.outcome, 'runtime-error');
    assert.match(stuck.message, /не закончилась бы никогда/);
});
