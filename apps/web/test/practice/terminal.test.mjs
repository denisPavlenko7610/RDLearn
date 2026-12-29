import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkTerminal} from '../../src/practice/terminal/check.ts';
import {isRunnerResult} from '../../../../packages/runner-protocol/protocol.ts';
import {maxTerminalCommands, replay, shortPath} from '../../src/practice/terminal/shell.ts';

const setup = {
    home: '/home/trainee',
    cwd: '/home/trainee',
    files: {
        '/home/trainee/logs/day.txt': 'ok\nERROR pump\nok\n',
        '/home/trainee/logs/night.txt': 'error door\nok\n',
        '/home/trainee/logs/old.tmp': 'x\n',
        '/home/trainee/my notes/a.txt': 'note\n',
        '/home/trainee/.secret': 'hidden\n',
    },
    processes: [
        {pid: 101, name: 'sensors', memoryMb: 40, port: 8080},
        {pid: 202, name: 'stuck', memoryMb: 900, stubborn: true},
    ],
    hosts: [
        {
            name: 'archive.local',
            address: '10.0.0.5',
            services: [{port: 80, pages: [{path: '/report', status: 200, body: '{"trains":7}'}]}],
        },
        {name: 'dark.local', address: '10.0.0.6', down: true},
    ],
};
const run = (...commands) => replay(setup, commands.join('\n'));
const last = (...commands) => run(...commands).steps.at(-1);
const out = (...commands) => last(...commands).stdout;

test('moves between folders and shows paths', () => {
    assert.equal(out('cd logs', 'pwd'), '/home/trainee/logs\n');
    assert.equal(out('cd "my notes"', 'pwd'), '/home/trainee/my notes\n');
    assert.equal(out('cd my\\ notes', 'pwd'), '/home/trainee/my notes\n');
    assert.equal(out('cd logs/../logs/.', 'cd ..', 'pwd'), '/home/trainee\n');
    assert.equal(out('cd /', 'cd', 'pwd'), '/home/trainee\n');
    assert.equal(out('cd ../../../..', 'pwd'), '/\n');
    assert.equal(out('cd logs', 'cd ..', 'cd -'), '/home/trainee/logs\n');
    assert.equal(last('cd -').problem, 'path');
    assert.equal(last('cd nowhere').problem, 'path');
    assert.equal(last('cd logs/day.txt').problem, 'folder');
    assert.equal(shortPath(setup, '/home/trainee/logs'), '~/logs');
    assert.equal(shortPath(setup, '/home/trainee2'), '/home/trainee2');
});

test('lists files, hides dot files and expands patterns', () => {
    assert.equal(out('ls'), 'logs/\nmy notes/\n');
    assert.match(out('ls -a'), /\.secret/);
    assert.equal(out('ls logs/*.txt'), 'logs/day.txt\nlogs/night.txt\n');
    assert.equal(last('ls logs/*.md').problem, 'path');
    assert.equal(last('ls "logs/*.txt"').problem, 'path');
    assert.equal(out('find . -name "*.txt" -type f'), './logs/day.txt\n./logs/night.txt\n./my notes/a.txt\n');
    assert.equal(out('find / -name day.txt'), '/home/trainee/logs/day.txt\n');
});

test('bash and PowerShell names lead to the same state', () => {
    const bash = run('mkdir -p a/b', 'cp logs/day.txt a/b', 'mv a/b/day.txt a/new.txt', 'rm -r logs');
    const powerShell = run(
        'New-Item -ItemType Directory a',
        'New-Item -ItemType Directory a\\b',
        'Copy-Item logs\\day.txt a\\b',
        'Move-Item a\\b\\day.txt a\\new.txt',
        'Remove-Item -Recurse logs',
    );
    assert.ok([...bash.steps, ...powerShell.steps].every(step => !step.problem));
    assert.deepEqual([...bash.state.files].sort(), [...powerShell.state.files].sort());
    assert.equal(bash.state.files.get('/home/trainee/a/new.txt'), 'ok\nERROR pump\nok\n');
    assert.equal(bash.state.files.has('/home/trainee/logs/day.txt'), false);
});

test('copies and moves whole folders and refuses to lose data', () => {
    const {state} = run('cp -r logs copy', 'mv logs "my notes"');
    assert.ok(state.files.has('/home/trainee/copy/day.txt'));
    assert.ok(state.files.has('/home/trainee/my notes/logs/day.txt'));
    assert.equal(state.files.has('/home/trainee/logs'), false);
    for (const command of ['cp logs copy', 'rm logs', 'cp logs/*.txt nowhere', 'mv logs/day.txt nowhere/x.txt']) {
        const {state: after, steps} = run(command);
        assert.ok(steps[0].problem, command);
        assert.deepEqual(after.files, run().state.files, command);
    }
    assert.ok(last('cd logs', 'rm -rf ../logs').problem);
    assert.ok(last('mv logs logs/inside').problem);
    assert.ok(last('cp logs/day.txt logs/day.txt').problem);
    assert.ok(last('rm -rf /').problem);
});

test('reads text through pipes and redirects', () => {
    assert.equal(out('cat logs/day.txt | grep ERROR'), 'ERROR pump\n');
    assert.equal(out('grep -i error logs/*.txt'), 'logs/day.txt:ERROR pump\nlogs/night.txt:error door\n');
    assert.equal(out('Get-Content logs/day.txt | Select-String error | Measure-Object -Line'), '1\n');
    assert.equal(out('tail -n 1 logs/night.txt'), 'ok\n');
    assert.equal(out('Get-Content -Tail 2 logs/day.txt'), 'ERROR pump\nok\n');
    assert.equal(out('head -n 0 logs/day.txt'), '');
    assert.equal(out('echo one > r.txt', 'echo "two  words" >> r.txt', 'cat r.txt'), 'one\ntwo  words\n');
    assert.equal(out('echo one > r.txt', 'echo two > r.txt', 'cat r.txt'), 'two\n');
    assert.equal(run('cat logs/day.txt > logs/day.txt').state.files.get('/home/trainee/logs/day.txt'), '');
});

test('links commands by their success', () => {
    assert.equal(out('mkdir x && cd x && pwd'), '/home/trainee/x\n');
    assert.equal(out('cd nowhere && pwd'), '');
    assert.equal(out('cd nowhere || echo no; pwd'), 'no\n/home/trainee\n');
});

test('explains mistakes instead of crashing', () => {
    const cases = {
        lss: 'unknown-command',
        toString: 'unknown-command',
        'cat "a': 'usage',
        'cat |': 'usage',
        '| cat': 'usage',
        'ls >': 'usage',
        'ls && && pwd': 'usage',
        'ls -z': 'usage',
        'head -n': 'usage',
        'head -n x logs/day.txt': 'usage',
        'echo `date`': 'unsupported',
        'echo $(pwd)': 'unsupported',
        'if true': 'unsupported',
        exit: 'unsupported',
        sudo: 'usage',
        'echo "$HOME': 'usage',
        'ls */x': 'unsupported',
        mkdir: 'usage',
        'kill 9': 'process',
    };
    for (const [command, problem] of Object.entries(cases)) {
        const step = last(command);
        assert.equal(step.problem, problem, command);
        assert.ok(step.stderr, command);
    }
    assert.equal(out('rm --help'), 'usage: rm [-r] <path>\n');
    assert.equal(run(...Array(maxTerminalCommands + 5).fill('pwd')).steps.length, maxTerminalCommands);
    const grown = run('echo 0123456789 > a', ...Array(40).fill('cat a a > b; cat b b > a'));
    assert.ok(grown.steps.some(step => step.problem === 'unsupported'));
});

test('stops processes politely or by force', () => {
    assert.match(out('ps'), /202\s+900 MB\s+stuck/);
    assert.match(out('ss'), /8080\s+101\s+sensors/);
    assert.deepEqual(
        run('kill 101 202').state.processes.map(({pid}) => pid),
        [202],
    );
    assert.deepEqual(
        run('kill -9 202').state.processes.map(({pid}) => pid),
        [101],
    );
    assert.deepEqual(
        run('Stop-Process -Id 202 -Force').state.processes.map(({pid}) => pid),
        [101],
    );
});

test('talks to pretend hosts only', () => {
    assert.match(out('nslookup archive.local'), /10\.0\.0\.5/);
    assert.match(out('ping 10.0.0.5'), /archive\.local/);
    assert.match(last('ping dark.local').stderr, /timed out/);
    assert.match(last('ping example.com').stderr, /Could not resolve/);
    assert.equal(out('curl http://archive.local/report'), '{"trains":7}\n');
    assert.match(out('curl -i archive.local/none'), /^HTTP\/1\.1 404/);
    assert.match(last('curl archive.local:81/').stderr, /refused/);
});

const goals = [
    {
        id: 'moved',
        title: 'Журналы в архиве',
        exists: ['/home/trainee/archive/day.txt'],
        missing: ['/home/trainee/logs/day.txt'],
    },
    {id: 'kept', title: 'Текст прежний', contents: {'/home/trainee/archive/day.txt': 'ok\nERROR pump\nok'}},
    {id: 'stopped', title: 'Служба остановлена', stopped: [202], running: [101]},
    {id: 'place', title: 'Терминал в архиве', cwd: '/home/trainee/archive'},
    {id: 'seen', title: 'Ошибка найдена', printed: 'ERROR pump'},
];
const check = (...commands) => checkTerminal('id', setup, goals, commands.join('\n'));
const right = ['mkdir archive', 'mv logs/day.txt archive', 'kill -9 202', 'cd archive', 'grep ERROR day.txt'];

test('accepts any way that leads to the goal', () => {
    const other = [
        'mkdir archive; cp logs/day.txt archive; rm logs/day.txt',
        'Stop-Process -Force 202',
        'cat archive/day.txt',
        'cd archive',
    ];
    for (const commands of [right, other]) {
        const result = check(...commands);
        assert.equal(result.status, 'passed', JSON.stringify(result.tests));
        assert.ok(isRunnerResult(result));
    }
});

test('rejects wrong solutions and names the goal that is left', () => {
    const left = result => result.tests.filter(({passed}) => !passed).map(({name}) => name);
    assert.deepEqual(left(check()), ['moved', 'kept', 'stopped', 'place', 'seen']);
    assert.deepEqual(left(check(...right.with(1, 'cp logs/day.txt archive'))), ['moved']);
    assert.deepEqual(left(check(...right.with(1, 'mv logs/day.txt archive; echo x > archive/day.txt'))), [
        'kept',
        'seen',
    ]);
    assert.deepEqual(left(check(...right.with(2, 'kill 202'))), ['stopped']);
    assert.deepEqual(left(check(...right.with(2, 'kill -9 101 202'))), ['stopped']);
    assert.deepEqual(left(check(...right.with(4, 'echo "ERROR pump"'))), ['seen']);
    assert.ok(isRunnerResult(check()));
});

test('searches in folders, sorts and counts repeats', () => {
    assert.equal(out('grep -rin error logs'), 'logs/day.txt:2:ERROR pump\nlogs/night.txt:1:error door\n');
    assert.equal(out('grep -v ok logs/day.txt'), 'ERROR pump\n');
    assert.equal(out('grep -c ok logs/day.txt'), '2\n');
    assert.equal(last('grep -c missing logs/day.txt').code, 1);
    assert.equal(out('sort logs/day.txt | uniq -c | sort -rn'), '      2 ok\n      1 ERROR pump\n');
    assert.equal(out('ls', 'pwd', 'history'), '    1  ls\n    2  pwd\n    3  history\n');
    assert.equal(last('grep -iz error logs/day.txt').problem, 'usage');
});
