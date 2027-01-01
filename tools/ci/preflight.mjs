// Runs the commands of the CI workflow on a clean copy of a commit, before it is pushed.
// npm run preflight [-- <ref>] [--only=web-quality,solutions]
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const ref = args.find((arg) => !arg.startsWith('--')) ?? 'HEAD';
const only = args.find((arg) => arg.startsWith('--only='))?.slice('--only='.length).split(',');
const root = mkdtempSync(path.join(tmpdir(), 'rdlearn-preflight-'));

/** One-line `run:` steps (longer ones only prepare the Linux image) and literal `env:` values of every job; publishing is left to CI. */
function readJobs(workflow) {
    const jobs = [];
    let job;
    let inEnv = false;
    for (const line of workflow.replaceAll('\r\n', '\n').split('\n')) {
        const name = line.match(/^ {2}([\w-]+):$/)?.[1];
        if (name) jobs.push(job = {name, env: {}, commands: []});
        if (!job) continue;
        const variable = inEnv && line.match(/^ {6}(\w+): (.+)$/);
        if (variable && !variable[2].includes('${{')) job.env[variable[1]] = variable[2].replace(/^'|'$/g, '');
        inEnv = line === '    env:' || (inEnv && line.startsWith('      '));
        const command = line.match(/^ {6}(?:- | {2})run: ([^|].*)$/)?.[1];
        if (command) job.commands.push(command);
    }
    return jobs.filter(({name, commands}) => name !== 'publish-pages' && commands.length > 0);
}

const succeeds = (command) => spawnSync(command, {shell: true, stdio: 'ignore'}).status === 0;

const python314 = (() => {
    const command = process.platform === 'win32' ? 'py' : 'python';
    const args = process.platform === 'win32'
        ? ['-3.14', '-c', 'import sys; print(sys.executable)']
        : ['-c', 'import sys; print(sys.executable if sys.version_info[:2] == (3, 14) else "")'];
    const result = spawnSync(command, args, {encoding: 'utf8'});
    const executable = result.stdout?.trim();
    return result.status === 0 && executable ? executable : undefined;
})();

/** Returns why a CI command cannot run on this machine, or nothing. */
function skipReason(command) {
    if (command.startsWith('tar ')) return 'packs the release';
    if (command.startsWith('npx playwright install-deps')) return 'installs Linux packages';
    if (command === 'npm run test:firestore' && !succeeds('java -version')) return 'no Java';
    if (command === 'npm run content:verify-python' && !python314) return 'CPython 3.14 is unavailable';
}

function run(directory, command, env) {
    console.log(`\n> ${command}`);
    const runEnv = {...process.env, CI: 'true', GITHUB_SHA: sha, ...env};
    if (command === 'npm run content:verify-python') runEnv.RDLEARN_PYTHON = python314;
    return spawnSync(command, {cwd: directory, shell: true, stdio: 'inherit', env: runEnv}).status === 0;
}

const git = (...gitArgs) => execFileSync('git', gitArgs, {encoding: 'utf8'}).trim();
const sha = git('rev-parse', ref);
console.log(`Checking ${git('log', '-1', '--format=%h %s', sha)} in ${root}`);
if (ref === 'HEAD' && git('status', '--porcelain')) console.log('Uncommitted changes are NOT checked.');
const archive = path.join(root, 'source.tar');
execFileSync('git', ['archive', '--format=tar', '-o', archive, sha]);

/** A new copy for every job, like in CI: the build of one job must not change the result of another. */
function checkout(name) {
    const directory = path.join(root, name);
    mkdirSync(directory);
    execFileSync('tar', ['-xf', '../source.tar'], {cwd: directory});
    return directory;
}

const workflow = readFileSync(path.join(checkout('workflow'), '.github', 'workflows', 'web-tests.yml'), 'utf8');
const jobs = readJobs(workflow).filter(({name}) => !only || only.includes(name));
if (jobs.length === 0) throw new Error('No CI jobs to run.');

const failed = [];
const skipped = [];
for (const job of jobs) {
    const directory = checkout(job.name);
    for (let command of job.commands) {
        const reason = skipReason(command);
        if (reason) {
            skipped.push(`${job.name}: ${command} (${reason})`);
            continue;
        }
        // CI gives every browser a job of its own; here one run covers them all.
        command = command.replace(' -- --project=${{ matrix.browser }} --shard=${{ matrix.part }}', '');
        command = command.replace('playwright install ${{ matrix.browser }}', 'playwright install chromium firefox webkit');
        // On Windows the Chromium project is Edge.
        if (process.platform === 'win32') command = command.replace('--project=chromium', '--project=edge');
        if (run(directory, command, job.env)) continue;
        failed.push(`${job.name}: ${command}`);
        if (command === 'npm ci') break;
    }
}

console.log('\n=== preflight ===');
for (const line of skipped) console.log('SKIPPED ' + line);
for (const line of failed) console.log('FAILED  ' + line);
if (failed.length > 0) {
    console.log('The copies are kept: ' + root);
    process.exitCode = 1;
} else {
    console.log(only ? `Passed only: ${only.join(', ')}.` : 'All checks that can run here passed.');
    rmSync(root, {recursive: true, force: true});
}
