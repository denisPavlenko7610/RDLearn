import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import Ajv from 'ajv';
import {findExerciseProblems} from '../../../../tools/content/exercise-tests.mjs';
import {checkTerminal} from '../../src/practice/terminal/check.ts';
import {replay} from '../../src/practice/terminal/shell.ts';

const home = '/home/trainee';
const base = {home, cwd: home, files: {[`${home}/log.txt`]: 'one\ntwo\n'}};
const session = setup => {
    const run = (...commands) => replay({...base, ...setup}, commands.join('\n'));
    const last = (...commands) => run(...commands).steps.at(-1);
    return {run, last, out: (...commands) => last(...commands).stdout};
};
const readJson = path => JSON.parse(readFileSync(new URL(`../../../../content/${path}`, import.meta.url), 'utf8'));
const isValid = new Ajv({strict: true}).compile(readJson('schemas/exercise.schema.json'));
const authored = readJson('courses/foundations/command-line/cli-lesson-001/cli-ex-001.json');

/** The right commands pass the authoring check and reach every goal; each wrong set leaves the named goals. */
function verify(setup, tests, right, wrong) {
    const terminal = {...base, ...setup};
    const exercise = {...authored, terminal, tests, solution: right.join('\n')};
    assert.ok(isValid(exercise), JSON.stringify(isValid.errors));
    assert.deepEqual(findExerciseProblems(exercise), []);
    for (const [commands, left] of wrong) {
        const result = checkTerminal('id', terminal, tests, commands.join('\n'));
        assert.deepEqual(
            result.tests.filter(({passed}) => !passed).map(({name}) => name),
            left,
            commands.join('; '),
        );
    }
}

test('reads and changes variables in bash and PowerShell', () => {
    const {out, last, run} = session({env: {STATION: 'Горизонт'}});
    assert.equal(
        out('echo "$STATION: ${STATION}" \'$STATION\' $env:STATION'),
        'Горизонт: Горизонт $STATION Горизонт\n',
    );
    assert.equal(out('NAME=a; echo $NAME'), 'a\n');
    assert.equal(out('echo a $NOTHING b "$NOTHING"'), 'a b \n');
    assert.equal(out('$env:MODE = "night shift"', 'echo $MODE'), 'night shift\n');
    assert.equal(out('$env:Path += ":/opt"', 'echo $PATH'), '/usr/bin:/opt\n');
    assert.equal(out('LOCAL=1', 'export SHARED=2', 'env'), out('export SHARED=2', 'Get-ChildItem Env:'));
    assert.equal(last('LOCAL=1', 'printenv LOCAL').code, 1);
    assert.equal(out('LOCAL=1', 'export LOCAL', 'printenv LOCAL'), '1\n');
    assert.equal(out('X=1 printenv X'), '1\n');
    assert.equal(out('X=1 printenv X', 'echo "[$X]"'), '[]\n');
    assert.equal(out('unset STATION', 'echo "[$STATION]"'), '[]\n');
    assert.equal(out('echo costs 5$ \\$HOME "\\"q\\""'), 'costs 5$ $HOME "q"\n');
    assert.equal(run('echo a=b > x=y').state.files.get(`${home}/x=y`), 'a=b\n');
});

test('reports exit codes and separates errors from output', () => {
    const {out, last, run} = session();
    assert.equal(out('cat none', 'echo $?'), '1\n');
    assert.equal(out('lss', 'echo $LASTEXITCODE'), '127\n');
    assert.equal(out('grep three log.txt || echo none'), 'none\n');
    assert.equal(last('grep three log.txt').problem, undefined);
    assert.equal(out('false; echo $?; true; echo $?'), '1\n0\n');
    const {steps, state} = run('cat none 2> err.txt', 'cat log.txt none > all.txt 2>&1', 'cat none 2>/dev/null');
    assert.ok(steps.every(step => !step.stderr && !step.problem && step.code === 1));
    assert.match(state.files.get(`${home}/err.txt`), /No such file/);
    assert.match(state.files.get(`${home}/all.txt`), /No such file/);
    assert.equal(state.files.has('/dev/null'), false);
});

test('runs scripts with their own folder, variables and values', () => {
    const files = {
        [`${home}/backup.sh`]:
            '#!/bin/bash\n# copy\nmkdir -p $1\ncp log.txt $1/\ncd $1\nCOUNT=5\necho saved to $1 of $#\n',
        [`${home}/steps.sh`]: 'cat none\necho after\n',
        [`${home}/strict.sh`]: 'set -e\ncat none\necho after\n',
        [`${home}/code.sh`]: 'echo before\nexit 3; echo never\n',
        [`${home}/bare.sh`]: 'cat none 2>/dev/null\nexit\n',
        [`${home}/loop.sh`]: 'bash loop.sh; bash loop.sh\n',
        [`${home}/see.sh`]: 'echo "[$LOCAL][$SHARED]"\n',
        [`${home}/show.ps1`]: 'Write-Output "$($args)"\n',
        [`${home}/args.ps1`]: 'Write-Output "first: $args[0]"\n',
        [`${home}/vars.sh`]: 'FROM=script\n',
    };
    const {out, last, run} = session({files: {...base.files, ...files}});
    const {state, steps} = run('bash backup.sh copies');
    assert.equal(steps[0].stdout, 'saved to copies of 1\n');
    assert.equal(state.files.get(`${home}/copies/log.txt`), 'one\ntwo\n');
    assert.equal(state.cwd, home);
    assert.equal(state.env.has('COUNT'), false);
    assert.equal(last('./backup.sh copies').code, 126);
    assert.equal(last('./backup.sh copies').problem, 'permission');
    assert.equal(out('chmod +x backup.sh', './backup.sh copies'), 'saved to copies of 1\n');
    assert.equal(out('.\\args.ps1 night'), 'first: night\n');
    assert.equal(last('.\\show.ps1').problem, 'unsupported');
    assert.equal(out('bash steps.sh'), 'after\n');
    assert.match(last('bash steps.sh').stderr, /No such file/);
    assert.equal(out('bash strict.sh'), '');
    assert.deepEqual([last('bash code.sh').stdout, last('bash code.sh').code], ['before\n', 3]);
    assert.equal(out('bash code.sh && echo yes || echo no'), 'before\nno\n');
    assert.equal(last('bash bare.sh').code, 1);
    assert.equal(last('bash loop.sh').problem, 'unsupported');
    assert.equal(out('LOCAL=1', 'export SHARED=2', 'bash see.sh'), '[][2]\n');
    assert.equal(out('bash vars.sh', 'echo "[$FROM]"'), '[]\n');
    assert.equal(out('source vars.sh', 'echo "[$FROM]"'), '[script]\n');
    assert.equal(out('bash steps.sh 2>/dev/null | wc -l'), '1\n');
});

test('returns a program to PATH', () => {
    const setup = {
        files: {'/opt/station/report': 'echo Поездов: 7\n'},
        access: {'/opt/station/report': {mode: '755'}},
    };
    const {last, out} = session(setup);
    assert.equal(last('report').code, 127);
    assert.equal(last('which report').problem, 'unknown-command');
    assert.equal(out('export PATH="$PATH:/opt/station"', 'which report'), '/opt/station/report\n');
    verify(
        setup,
        [
            {
                id: 'report',
                title: 'Отчёт запускается по имени',
                printed: 'Поездов: 7',
                env: {PATH: '/usr/bin:/opt/station'},
            },
        ],
        ['export PATH=$PATH:/opt/station', 'report'],
        [
            [['/opt/station/report'], ['report']],
            [['$env:PATH += ":/opt/station"', 'report'], []],
            [['export PATH=$PATH:/opt/station', 'echo "Поездов: 7"'], ['report']],
        ],
    );
});

test('a script the learner wrote does its work, but its own text proves nothing', () => {
    const write = ["echo 'mkdir copy' > b.sh", "echo 'cp log.txt copy' >> b.sh"];
    verify(
        {},
        [
            {id: 'script', title: 'Скрипт сохранён', contents: {[`${home}/b.sh`]: 'mkdir copy\ncp log.txt copy'}},
            {id: 'copy', title: 'Копия готова', contents: {[`${home}/copy/log.txt`]: 'one\ntwo\n'}},
        ],
        [...write, 'bash b.sh'],
        [
            [write, ['copy']],
            [['mkdir copy; cp log.txt copy'], ['script']],
        ],
    );
    const goal = [{id: 'seen', title: 'Журнал прочитан', printed: 'secret'}];
    const check = commands => checkTerminal('id', base, goal, commands.join('\n')).status;
    assert.equal(check(["echo 'echo secret' > c.sh", 'bash c.sh']), 'failed-tests');
    assert.equal(check(["echo 'echo secret' > c.sh", 'mv c.sh d.sh', 'bash d.sh']), 'failed-tests');
});

test('keeps rights of owners and lets root through', () => {
    const setup = {
        sudo: true,
        files: {'/srv/keys/door.txt': 'code\n', '/srv/readme.txt': 'hi\n', [`${home}/own.txt`]: 'mine\n'},
        access: {'/srv/keys': {mode: '700'}, '/srv/readme.txt': {mode: '600'}},
    };
    const {last, out, run} = session(setup);
    for (const command of [
        'cat /srv/readme.txt',
        'cat /srv/keys/door.txt',
        'ls /srv/keys',
        'cd /srv/keys',
        'touch /srv/new',
        'rm -f /srv/readme.txt',
        'mv /srv/readme.txt .',
        'echo x > /srv/readme.txt',
        'sudo echo x > /srv/new',
        'chmod 644 /srv/readme.txt',
        'chown trainee own.txt',
        'cp own.txt /srv',
        'mkdir -p /srv/a/b',
    ]) {
        const {state, steps} = run(command);
        assert.equal(steps[0].problem, 'permission', command);
        assert.deepEqual(state.files, run().state.files, command);
    }
    assert.equal(out('sudo cat /srv/keys/door.txt'), 'code\n');
    assert.equal(out('sudo whoami; whoami'), 'root\ntrainee\n');
    assert.equal(last('sudo cat none', 'cat /srv/readme.txt').problem, 'permission');
    assert.match(out('ls -l /srv'), /drwx------ {2}root/);
    assert.equal(out('sudo chmod o+r /srv/readme.txt', 'cat /srv/readme.txt'), 'hi\n');
    assert.equal(last('chmod u-r own.txt', 'cat own.txt').problem, 'permission');
    assert.equal(last('chmod -w own.txt', 'echo x > own.txt').problem, 'permission');
    assert.equal(run('chmod 755 own.txt', 'chmod go=r,u-x own.txt').state.access.get(`${home}/own.txt`).mode, 0o644);
    assert.equal(run('sudo chown -R trainee /srv/keys').state.access.get('/srv/keys/door.txt').owner, 'trainee');
    assert.equal(
        run('cp own.txt copy.txt', 'mv own.txt moved.txt').state.access.get(`${home}/moved.txt`).owner,
        'trainee',
    );
    assert.equal(last('chmod 999 own.txt').problem, 'usage');
    assert.equal(session({...setup, sudo: undefined}).last('sudo whoami').problem, 'permission');
});

test('grants exactly the right that is needed', () => {
    verify(
        {
            sudo: true,
            files: {'/etc/sensors.conf': 'rate=5\n'},
            access: {'/etc/sensors.conf': {mode: '600'}},
            services: [{name: 'sensors', status: 'failed', user: 'sensor', needs: '/etc/sensors.conf', port: 8080}],
        },
        [
            {id: 'works', title: 'Сборщик работает', services: {sensors: {status: 'running', enabled: true}}},
            {id: 'narrow', title: 'Чужие не могут менять настройки', modes: {'/etc/sensors.conf': '644'}},
        ],
        [
            'journalctl -u sensors',
            'sudo chmod 644 /etc/sensors.conf',
            'sudo systemctl restart sensors',
            'sudo systemctl enable sensors',
        ],
        [
            [
                [
                    'sudo chmod 777 /etc/sensors.conf',
                    'sudo Start-Service sensors',
                    'sudo Set-Service sensors -StartupType Automatic',
                ],
                ['narrow'],
            ],
            [
                ['sudo systemctl start sensors', 'sudo systemctl enable sensors'],
                ['works', 'narrow'],
            ],
            [['systemctl restart sensors'], ['works', 'narrow']],
        ],
    );
});

test('manages services, their processes and logs', () => {
    const setup = {
        sudo: true,
        processes: [{pid: 12, name: 'old-api', memoryMb: 10, port: 80}],
        services: [
            {name: 'api', status: 'stopped', port: 80, log: '02:10 Stopped\n'},
            {name: 'clock', status: 'running', enabled: true},
        ],
    };
    const {last, out, run} = session(setup);
    assert.match(out('systemctl status clock'), /running[\s\S]*enabled[\s\S]*PID/);
    assert.equal(last('systemctl status api').code, 3);
    assert.match(out('Get-Service'), /stopped {2}disabled {2}api/);
    assert.equal(last('systemctl stop clock').problem, 'permission');
    assert.equal(last('systemctl status none').problem, 'service');
    assert.equal(last('sudo systemctl start api').problem, 'service');
    assert.match(out('sudo systemctl start api', 'journalctl -u api -n 1'), /port 80 is already in use/);
    assert.equal(run('kill 12', 'sudo systemctl start api').state.services[0].status, 'running');
    const pid = run().state.services[1].pid;
    assert.equal(last(`kill ${pid}`).problem, 'permission');
    const killed = run(`sudo kill ${pid}`).state;
    assert.equal(killed.services[1].status, 'failed');
    assert.notEqual(run('sudo systemctl restart clock').state.services[1].pid, pid);
    assert.equal(
        run('sudo Stop-Service clock').state.processes.some(({name}) => name === 'clock'),
        false,
    );
});

const pages = [
    {path: '/reports', status: 200, body: '[]', responseHeaders: {'Content-Type': 'application/json'}},
    {
        method: 'POST',
        path: '/reports',
        headers: {'Content-Type': 'application/json'},
        sent: '{"id":7,"trains":3}',
        status: 201,
        body: '{"id":7}',
    },
    {method: 'POST', path: '/reports', status: 400, body: 'Bad JSON'},
    {method: 'PUT', path: '/reports/7', status: 200, body: '', once: true, lost: true},
    {method: 'PUT', path: '/reports/7', status: 204, body: ''},
    {path: '/private', headers: {Authorization: 'Bearer night'}, status: 200, body: 'ok'},
    {path: '/private', status: 401, body: 'Who are you?'},
    {path: '/old', status: 301, body: '', responseHeaders: {Location: '/reports?day=1'}},
    {path: '/reports?day=1', status: 200, body: 'day one'},
    {path: '/round', status: 302, body: '', responseHeaders: {Location: '/round'}},
];
const hosts = [
    {
        name: 'archive.local',
        address: '10.0.0.5',
        services: [
            {port: 80, pages},
            {port: 443, certificate: 'valid', pages},
        ],
    },
    {name: 'fake.local', address: '10.0.0.9', services: [{port: 443, certificate: 'self-signed', pages}]},
    {name: 'localhost', address: '127.0.0.1', services: [{port: 8080, pages: [{path: '/', status: 200, body: 'up'}]}]},
];

test('sends methods, headers and bodies', () => {
    const {out, last} = session({hosts, sudo: true, services: [{name: 'web', status: 'stopped', port: 8080}]});
    const json = '-H "Content-Type: application/json"';
    assert.equal(out('curl -I http://archive.local/reports'), 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n');
    assert.match(
        out(`curl -i ${json} -d '{ "trains": 3, "id": 7 }' http://archive.local/reports`),
        /^HTTP\/1.1 201 Created/,
    );
    assert.equal(out('curl -d \'{"id":7,"trains":3}\' http://archive.local/reports'), 'Bad JSON\n');
    assert.match(out('curl -i -X DELETE http://archive.local/reports'), /405 Method Not Allowed/);
    assert.match(out('curl -i http://archive.local/none'), /404 Not Found/);
    assert.equal(out('curl http://archive.local/private'), 'Who are you?\n');
    assert.equal(out('curl -H "authorization: Bearer night" http://archive.local/private'), 'ok\n');
    assert.equal(out('curl http://archive.local/reports?day=1'), 'day one\n');
    assert.equal(out('curl -L http://archive.local/old'), 'day one\n');
    assert.match(last('curl -L http://archive.local/round').stderr, /Too many redirects/);
    assert.equal(last('curl -f http://archive.local/none').code, 22);
    assert.equal(last('Invoke-WebRequest http://archive.local/none').problem, 'network');
    assert.equal(
        out(
            'Invoke-RestMethod -Method Post -ContentType application/json -Body \'{"id":7,"trains":3}\' http://archive.local/reports',
        ),
        '{"id":7}\n',
    );
    assert.equal(out('curl https://archive.local/reports'), '[]\n');
    assert.match(last('curl https://fake.local/').stderr, /self-signed/);
    assert.match(last('curl https://localhost:8080/').stderr, /refused/);
    assert.equal(out('sudo systemctl start web', 'curl localhost:8080'), 'up\n');
    assert.equal(last('curl -H broken http://archive.local/').problem, 'usage');
});

test('sees what reached the host, repeats included', () => {
    const put = 'curl -X PUT -d x http://archive.local/reports/7';
    const post = `curl -H "Content-Type: application/json" -d '{"id":7,"trains":3}' http://archive.local/reports`;
    verify(
        {hosts},
        [
            {
                id: 'once',
                title: 'Отчёт отправлен один раз',
                requests: [
                    {
                        method: 'POST',
                        url: 'http://archive.local/reports',
                        body: '{"id": 7, "trains": 3}',
                        status: 201,
                        times: 1,
                    },
                ],
            },
            {
                id: 'updated',
                title: 'Запись обновлена',
                requests: [{method: 'PUT', url: 'http://archive.local/reports/7', status: 204}],
            },
        ],
        [post, `${put} 2>/dev/null`, put],
        [
            [[post, post, put, put], ['once']],
            [[post, put], ['updated']],
            [[], ['once', 'updated']],
        ],
    );
});

test('takes a secret out of a script', () => {
    const script = `${home}/send.sh`;
    verify(
        {files: {[script]: 'TOKEN=abc\ncurl $TOKEN\n'}},
        [
            {id: 'clean', title: 'Ключа в скрипте нет', lacks: {[script]: 'abc'}},
            {id: 'env', title: 'Ключ в окружении', env: {TOKEN: 'new'}},
            {id: 'closed', title: 'Файл закрыт от чужих', modes: {[script]: '600'}, owners: {[script]: 'trainee'}},
        ],
        [`echo 'curl $TOKEN' > send.sh`, 'export TOKEN=new', 'chmod 600 send.sh'],
        [
            [
                ['rm send.sh', 'TOKEN=new'],
                ['clean', 'env', 'closed'],
            ],
            [['export TOKEN=new', 'chmod go-rwx send.sh'], ['clean']],
        ],
    );
});

test('the authoring check names broken descriptions', () => {
    const problems = (terminal, tests = authored.tests) =>
        findExerciseProblems({...authored, terminal: {...authored.terminal, ...terminal}, tests}).join('\n');
    const service = {name: 'api', status: 'running'};
    assert.match(problems({services: [service, service]}), /duplicate service/);
    assert.match(problems({access: {'/none': {mode: '600'}}}), /missing path \/none/);
    assert.match(
        problems({}, [{id: 'api', title: 'Служба', services: {api: {status: 'running'}}}]),
        /unknown service api/,
    );
    const page = {...authored, terminal: {...authored.terminal, access: {[home]: {mode: '9'}}}};
    assert.equal(isValid(page), false);
});

test('a failed command does not stop the pipeline', () => {
    const {last, run} = session();
    assert.equal(last('cat none | wc -l').stdout, '0\n');
    assert.match(last('cat none | wc -l').stderr, /No such file/);
    assert.equal(last('cat none 2>&1 | grep such').stdout, 'cat: none: No such file or directory\n');
    assert.equal(run('exit 2>/dev/null; echo on').steps[0].stdout, 'on\n');
    assert.equal(last('cat log.txt 2> a.txt extra').problem, 'usage');
});
