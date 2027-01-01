import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {tmpdir} from 'node:os';
import {languageIds, languages} from '../../apps/web/src/learning/languages.ts';
import {changedSnippets, snippets, verify, wrap} from './verify-compare.mjs';

const comparison = code => ['```compare lua', 'print(1)', '=== javascript typescript', code, '> note', '```'].join('\n');

function lesson(t, markdown) {
    const dir = mkdtempSync(join(tmpdir(), 'compare-test-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const file = join(dir, 'lesson.md');
    writeFileSync(file, markdown);
    return file;
}

test('shared variants are checked separately and the source language is included', () => {
    const second = '```compare python\nprint(1)\n=== javascript\nconsole.log(1)\n> note\n```';
    assert.deepEqual([...snippets(comparison('console.log(1)') + '\n' + second)].map(v => [v.index, v.id]),
        [[1, 'javascript'], [1, 'typescript'], [2, 'python'], [2, 'javascript']]);
    assert.throws(() => [...snippets(comparison(''))], /invalid compare #1/);
});

test('only changed code is compiled in a pull request', () => {
    const old = comparison('console.log(1)');
    assert.deepEqual(changedSnippets(old.replace('note', 'updated'), old), []);
    assert.deepEqual(changedSnippets(comparison('console.log(2)'), old).map(s => s.id), ['javascript', 'typescript']);
    assert.equal(changedSnippets(old, '').length, 2);
});

test('the workflow CLI accepts a clean diff and rejects invalid bases', t => {
    const script = fileURLToPath(new URL('./verify-compare.mjs', import.meta.url));
    const cwd = dirname(lesson(t, ''));
    const git = (...args) => execFileSync('git', args, {cwd, encoding: 'utf8'}).trim();
    git('init', '--quiet');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'Baseline');
    const check = base => execFileSync(process.execPath, [script, '--strict', '--since=' + base], {
        cwd, encoding: 'utf8', stdio: 'pipe',
    });
    const base = git('rev-parse', 'HEAD');
    assert.match(check(base), /0 passed, 0 failed, 0 skipped/);
    assert.throws(() => check('invalid'), /Expected --since/);
});

test('all language commands receive the wrapped source', t => {
    const file = lesson(t, ['```compare lua', 'print("Hi")',
        ...languageIds.map(id => '=== ' + id + '\n' + languages[id].sample + '\n> note'), '```'].join('\n'));
    let count = 0;
    assert.ok(verify([file], languageIds, true, (exe, args, {cwd}) => {
        const id = languageIds[count++];
        const source = readFileSync(join(cwd, id === 'csharp' ? 'Program.cs' : args.at(-1)), 'utf8');
        assert.ok(source.includes(languages[id].sample));
        assert.ok(exe);
        return {status: 0};
    }));
    assert.equal(count, 12);
    assert.match(wrap('go', 'fmt.Println(1)'), /import "fmt"/);
    assert.equal(wrap('c', 'int main(void) {}').match(/int main/g).length, 1);
});

test('missing tools are reported and strict mode fails', t => {
    const file = lesson(t, comparison('console.log(1)'));
    const errors = t.mock.method(console, 'error', () => {
    });
    for (const strict of [false, true]) {
        const run = (_, args) => args.includes('--check') ? {status: 0} : {error: {code: 'ENOENT'}};
        assert.equal(verify([file], languageIds, strict, run), !strict);
    }
    assert.match(errors.mock.calls[0].arguments[0], /lesson.md compare #1 \[typescript\] missing tool/);
});

test('Node parses without executing and reports invalid syntax with the block location', t => {
    const errors = t.mock.method(console, 'error', () => {
    });
    const check = code => verify([lesson(t, comparison(code))], ['javascript'], true);
    assert.equal(check('throw new Error("must not run");'), true);
    assert.equal(check('const x = ;'), false);
    assert.match(errors.mock.calls[0].arguments[0], /lesson.md compare #1 \[javascript\]/);
});