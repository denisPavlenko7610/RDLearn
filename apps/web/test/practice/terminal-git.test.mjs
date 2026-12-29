import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {checkTerminal} from '../../src/practice/terminal/check.ts';
import {drawCommits} from '../../src/practice/terminal/git/picture.ts';
import {diffText, mergeTexts} from '../../src/practice/terminal/git/text-lines.ts';
import {writeEdit} from '../../src/practice/terminal/editor.ts';
import {replay} from '../../src/practice/terminal/shell.ts';

const home = '/home/trainee';
const cwd = `${home}/station`;
const server = 'https://git.horizon.example/air.git';
const base = {home, cwd, files: {}, git: {remotes: {[server]: {}}}};
const run = (commands, setup = {}) => replay({...base, ...setup}, commands.trim().replace(/\n\s+/g, '\n'));
const last = (commands, setup) => run(commands, setup).steps.at(-1);
const start = 'git init\necho one > a.txt\ngit add .\ngit commit -m "One"';

/** Both sides change one line, and the server moves on in the meantime. */
const scenario = `
    git init
    echo a > a.txt
    echo b >> a.txt
    echo c >> a.txt
    git add .
    git commit -m "Start"
    git remote add origin ${server}
    git push -u origin main
    git switch -c feature
    echo A > a.txt
    echo b >> a.txt
    echo c >> a.txt
    git commit -am "Feature"
    git switch main
    echo Z > a.txt
    echo b >> a.txt
    echo c >> a.txt
    git commit -am "Main"
    git merge feature
    git status -s
    cat a.txt
    git merge --abort
    git status -s
    git merge feature
    git checkout --theirs a.txt
    git add a.txt
    git commit -m "Join"
    git log --oneline --graph --all
    git switch -c late HEAD~1
    echo l > late.txt
    git add .
    git commit -m "Late"
    git rebase main
    git log --oneline --graph --all
    git clone ${server} ../other
    cd ../other
    echo o > o.txt
    git add .
    git commit -m "Other"
    git push
    cd ../station
    git switch main
    git push
    git fetch
    git log --oneline --graph --all
    git pull --rebase
    git branch
    git status -s
    git checkout --theirs a.txt
    git add a.txt
    git rebase --continue
    git log --oneline
    git push
    git cherry-pick late
    git revert --no-edit HEAD
    git reset --soft HEAD~2
    git status -s
    git commit -m "Again"
    git reset --hard HEAD~1
    echo x > x.txt
    git add x.txt
    git stash
    git status -s
    git stash pop
    git status -s
    git diff --staged
    git tag v1
    git push origin v1
    git branch -d late
    git branch -a
    git log --oneline -3
`;

/** Only what a learner compares: numbers of commits and of files differ on every computer. */
const normalize = text =>
    text
        .replace(/\b[0-9a-f]{40}\b/g, '<id>')
        .replace(/\b[0-9a-f]{7}\b/g, '<id>')
        .replace(/^hint:.*\n/gm, '')
        .replace(/[ \t]+$/gm, '')
        .trim();

const shown = /^(?:git (?:status|log|diff|branch(?: -a)?$|stash list|tag)|cat)\b/;

test('answers and moves history like the installed Git', {skip: process.platform === 'win32'}, () => {
    const lines = scenario
        .trim()
        .split('\n')
        .map(line => line.trim());
    const folder = mkdtempSync(join(tmpdir(), 'rdlearn-git-'));
    try {
        mkdirSync(join(folder, 'station'));
        const script = [
            'exec 2>&1',
            `git init -q --bare -b main "${folder}/server.git"`,
            'git config --global user.name Trainee',
            'git config --global user.email trainee@horizon.example',
            'git config --global init.defaultBranch main',
            'git config --global log.decorate short',
            'cd station',
            ...lines.flatMap((line, index) => [
                `export GIT_AUTHOR_DATE="${1768208400 + index * 60} +0000" GIT_COMMITTER_DATE="${1768208400 + index * 60} +0000"`,
                `echo "@@@${index}"`,
                line.replaceAll(server, `"${folder}/server.git"`),
            ]),
        ].join('\n');
        const env = {PATH: process.env.PATH, HOME: folder, GIT_CONFIG_NOSYSTEM: '1', GIT_EDITOR: 'true', LANG: 'C'};
        const real = spawnSync('bash', ['-c', script], {cwd: folder, env, encoding: 'utf8'});
        const answers = real.stdout.split(/^@@@\d+\n/m).slice(1);
        const {steps} = run(scenario);
        assert.equal(answers.length, lines.length, real.stdout.slice(-500));
        lines.forEach((line, index) => {
            if (!shown.test(line)) return;
            const {stdout, stderr} = steps[index];
            // The real Git also names the main branch of the server.
            const answer = answers[index]
                .replaceAll(', origin/HEAD', '')
                .replace(/^ {2}remotes\/origin\/HEAD.*\n/m, '');
            assert.equal(normalize(stdout + stderr), normalize(answer), `${index}: ${line}`);
        });
    } finally {
        rmSync(folder, {recursive: true, force: true});
    }
});

test('explains what went wrong and changes nothing', () => {
    assert.match(last('git status').stderr, /not a git repository/);
    assert.match(last('git init\ngit comit').stderr, /most similar command is\n\tcommit/);
    assert.match(last(`${start}\ngit push`).stderr, /'origin' does not appear|no upstream branch/);
    assert.match(last('git init\ngit commit -m "x"', {git: {anonymous: true}}).stdout, /nothing to commit/);
    const unnamed = last('git init\necho a > a.txt\ngit add .\ngit commit -m "x"', {git: {anonymous: true}});
    assert.match(unnamed.stderr, /Please tell me who you are/);
    assert.equal(last(`${start}\necho two > a.txt\ngit commit`).problem, undefined);
    assert.equal(last('git').problem, undefined);
});

test('keeps changes that a switch would overwrite', () => {
    const busy = `${start}\ngit switch -c two\necho two > a.txt\ngit commit -am "Two"\necho three > a.txt\ngit switch main`;
    const {state, steps} = run(busy);
    assert.match(steps.at(-1).stderr, /would be overwritten by checkout/);
    assert.equal(state.files.get(`${cwd}/a.txt`), 'three\n');
});

test('starts hooks and obeys their exit code', () => {
    const hooked = `${start}
        echo "grep BAD a.txt && exit 1" > .git/hooks/pre-commit
        echo "exit 0" >> .git/hooks/pre-commit
        echo BAD > a.txt`;
    assert.match(last(`${hooked}\ngit commit -am "x"`).stdout, /ignored because it's not set as executable/);
    const enabled = `${hooked}\nchmod +x .git/hooks/pre-commit`;
    assert.equal(last(`${enabled}\ngit commit -am "x"`).code, 1);
    assert.equal(last(`${enabled}\ngit commit -am "x" --no-verify`).code, 0);
    assert.equal(last(`${enabled}\necho good > a.txt\ngit commit -am "x"`).code, 0);
});

test('refuses to change a closed branch of the server', () => {
    const closed = {git: {remotes: {[server]: {closed: ['main']}}}};
    const pushed = `${start}\ngit remote add origin ${server}\ngit push -u origin main\necho two > a.txt\ngit commit -am "Two"`;
    const refused = last(`${pushed}\ngit push`, closed);
    assert.match(refused.stdout, /protected branch hook declined/);
    assert.equal(refused.code, 1);
    assert.equal(last(`${pushed}\ngit push origin main:two`, closed).code, 0);
});

test('hides ignored files with their exceptions', () => {
    const files = {'a.log': '1', 'keep.log': '1', 'build/x.bin': '1', 'src/build/y.bin': '1', 'src/code.txt': '1'};
    const setup = {files: Object.fromEntries(Object.entries(files).map(([name, text]) => [`${cwd}/${name}`, text]))};
    const rules = 'git init\necho "*.log" > .gitignore\necho "!keep.log" >> .gitignore\necho "/build/" >> .gitignore';
    assert.deepEqual(last(`${rules}\ngit add .\ngit ls-files`, setup).stdout.trim().split('\n'), [
        '.gitignore',
        'keep.log',
        'src/build/y.bin',
        'src/code.txt',
    ]);
});

test('checks the result and not the way to it', () => {
    const goals = [
        {
            id: 'joined',
            title: 'Joined',
            git: {
                [cwd]: {
                    head: 'main',
                    clean: true,
                    branches: {main: {has: ['One', 'Two'], files: {'b.txt': 'b'}}, two: null},
                },
            },
        },
    ];
    const setup = {
        ...base,
        prepare: [...start.split('\n'), 'git switch -c two', 'echo b > b.txt', 'git add .', 'git commit -m "Two"'],
    };
    const check = commands => checkTerminal('id', setup, goals, commands).status;
    assert.equal(check('git switch main\ngit merge two\ngit branch -d two'), 'passed');
    assert.equal(check('git switch main\ngit cherry-pick two\ngit branch -D two'), 'passed');
    assert.equal(check('git switch main\ngit merge two'), 'failed-tests');
    assert.equal(check(''), 'failed-tests');
});

test('keeps what was written in the editor', () => {
    const text = 'one "quoted"\n$HOME stays\n';
    const {state, steps} = run(`mkdir docs\n${writeEdit('nano docs/note.txt', text)}`);
    assert.equal(state.files.get(`${cwd}/docs/note.txt`), text);
    assert.equal(steps.at(-1).command, 'nano docs/note.txt');
    assert.equal(last('nano docs/note.txt && ls').problem, 'usage');
    assert.equal(last(writeEdit('nano nowhere/note.txt', 'x')).problem, 'path');
});

test('merges far changes and marks near ones', () => {
    const names = {ours: 'HEAD', theirs: 'two'};
    assert.deepEqual(mergeTexts('a\nb\nc\n', 'A\nb\nc\n', 'a\nb\nC\n', names), {text: 'A\nb\nC\n', conflicts: 0});
    assert.deepEqual(mergeTexts('a\nb\n', 'A\nb\n', 'x\nb\n', names), {
        text: '<<<<<<< HEAD\nA\n=======\nx\n>>>>>>> two\nb\n',
        conflicts: 1,
    });
    assert.equal(diffText('a\nb\n', 'a\nc\n'), '@@ -1,2 +1,2 @@\n a\n-b\n+c\n');
    assert.equal(diffText('same\n', 'same\n'), '');
});

test('draws every branch in its own lane and remembers lost commits', () => {
    const {state} = run(`${start}
        git switch -c two
        echo two > a.txt
        git commit -am "Two"
        git switch main
        echo b > b.txt
        git add .
        git commit -m "Three"
        git merge two -m "Join"
        git reset --hard HEAD~1`);
    const {rows, lanes} = drawCommits(state.git.repositories.get(cwd));
    assert.equal(lanes >= 2, true);
    const lost = rows.filter(row => row.lost).map(row => row.title);
    assert.deepEqual(lost, ['Join']);
    assert.deepEqual(rows.find(row => row.title === 'Three').labels, [{kind: 'head', name: 'main'}]);
    assert.notEqual(rows.find(row => row.title === 'Two').lane, rows.find(row => row.title === 'Three').lane);
});
