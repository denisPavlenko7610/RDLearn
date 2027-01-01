// Compiles C# programs in one process and runs each one with .NET in a process of its own.
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const compilerProject = path.join(import.meta.dirname, 'program-compiler', 'ProgramCompiler.csproj');
/** Sends the requests to a server, see web-startup. */
const startupHook = path.join(path.dirname(compilerProject), 'bin', 'Release', 'net11.0', 'WebStartup.dll');
const timeoutMs = 60_000;

function dotnet(args, options = {}) {
    return new Promise((resolve) => {
        const child = spawn('dotnet', args, {windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], ...options});
        let stdout = '';
        let stderr = '';
        child.stdout.setEncoding('utf8').on('data', (chunk) => {
            stdout += chunk;
        });
        child.stderr.setEncoding('utf8').on('data', (chunk) => {
            stderr += chunk;
        });
        child.on('error', (error) => resolve({code: -1, stdout, stderr: `${stderr}${error.message}`}));
        child.on('close', (code, signal) => resolve({
            code: code ?? -1,
            stdout: stdout.replace(/\r\n/g, '\n'),
            stderr: signal ? `${stderr}\nStopped by ${signal}, the limit is ${timeoutMs / 1000} seconds.` : stderr,
        }));
    });
}

/**
 * Takes programs `{ source, nullable, compileOnly, requests }` and returns `{ compiled, code, stdout, stderr }` in the same order.
 * `requests` make the program an ASP.NET Core server and are sent to it.
 * Compiler errors are in `stderr`; `code` is 0 only when the program compiled and, unless `compileOnly`, finished without an exception.
 */
export async function runDotnetPrograms(programs, {maxParallelism = -1} = {}) {
    const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-programs-'));
    try {
        const input = path.join(temporaryRoot, 'programs.json');
        const report = path.join(temporaryRoot, 'results.json');
        await writeFile(input, JSON.stringify(programs.map(({source, nullable = false, requests}) => ({
            source,
            nullable,
            web: requests !== undefined
        }))));
        const compiler = await dotnet(['run', '--no-launch-profile', '--configuration', 'Release', '--project', compilerProject, '--', input, temporaryRoot, report, String(maxParallelism)]);
        if (compiler.code !== 0) throw new Error(`The program compiler failed.\n${compiler.stdout}\n${compiler.stderr}`);
        const compiled = JSON.parse(await readFile(report, 'utf8'));

        const results = [];
        let next = 0;

        async function work() {
            while (next < programs.length) {
                const index = next;
                next += 1;
                const {compileOnly, requests} = programs[index];
                const {compiled: success, errors} = compiled[index];
                if (!success) results[index] = {compiled: false, code: 1, stdout: '', stderr: errors.join('\n')};
                else if (compileOnly) results[index] = {compiled: true, code: 0, stdout: '', stderr: ''};
                else {
                    const directory = path.join(temporaryRoot, String(index));
                    const env = requests === undefined ? process.env : {
                        ...process.env,
                        DOTNET_STARTUP_HOOKS: startupHook,
                        RDLEARN_REQUESTS: requests
                    };
                    results[index] = {
                        compiled: true, ...await dotnet(['exec', path.join(directory, 'Program.dll')], {
                            cwd: directory,
                            timeout: timeoutMs,
                            env
                        })
                    };
                }
            }
        }

        const workers = Math.max(2, os.availableParallelism());
        await Promise.all(Array.from({length: maxParallelism === -1 ? workers : Math.min(workers, maxParallelism)}, work));
        return results;
    } finally {
        await rm(temporaryRoot, {recursive: true, force: true});
    }
}