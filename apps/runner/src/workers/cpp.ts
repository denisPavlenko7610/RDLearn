import {compileArguments, linkArguments, type Dialect} from '../../../../packages/cpp-kit/arguments.ts';
import {runTool, type Compiler} from '../../../../packages/cpp-kit/clang.ts';
import type {Tree} from '../../../../packages/cpp-kit/resources.ts';
import type {Execution} from './check.ts';
import {translateCompilerMessage, translateProgramErrors} from './cpp-messages.ts';
import {findMissingInclude} from './missing-include.ts';
import {capOutput, maxProducedLength, maxProducedLines, maxStderrLength, maxStdoutLength} from './output-cap.ts';
import type {ScriptError} from './script-worker.ts';
import {createWasi} from './wasi.ts';

interface SourceFile {
    name: string;
    text: string;
    /** Lines of the learner's text before this file. */
    offset: number;
}
type Build = {program: WebAssembly.Module; warnings: ScriptError[]} | {errors: ScriptError[]};

const overflowMessage = 'Слишком много строк или символов в выводе.';
const recursionMessage = 'Программа исчерпала стек. Частая причина: функция вызывает саму себя и не останавливается.';
const stoppedMessage = 'Программа остановилась с ошибкой.';

/** `// robot.h` on its own line starts another file when the program includes its own headers. */
export function splitFiles(source: string, extension: string): SourceFile[] {
    const main = `main.${extension}`;
    if (!/^[ \t]*#[ \t]*include[ \t]*"/m.test(source)) return [{name: main, text: source, offset: 0}];
    const files: SourceFile[] = [];
    source.split('\n').forEach((line, index) => {
        const name = /^\/\/ ([\w-]+\.(?:h|hpp|c|cpp))\s*$/.exec(line)?.[1];
        if (name) files.push({name, text: '', offset: index + 1});
        else {
            if (!files.length) files.push({name: main, text: '', offset: 0});
            files[files.length - 1].text += line + '\n';
        }
    });
    return files.filter(({text}) => text.trim());
}

/** Reads the messages of the compiler; a message about a template points to the learner's line that asked for it. */
export function readDiagnostics(log: string, files: SourceFile[], severity: 'error' | 'warning'): ScriptError[] {
    const found: ScriptError[] = [];
    const own = (name: string) => files.find(file => file.name === name.replace(/^\.\//, ''));
    let foreign: ScriptError | undefined;
    for (const line of log.split('\n')) {
        const match = /^(\S+?):(\d+):(\d+): (?:fatal )?(error|warning|note): (.*)$/.exec(line);
        if (!match) continue;
        const [, name, row, column, kind, text] = match;
        const file = own(name);
        if (kind === 'note') {
            if (foreign && file) {
                Object.assign(foreign, {line: Number(row) + file.offset, column: Number(column)});
                found.push(foreign);
                foreign = undefined;
            }
            continue;
        }
        if (foreign) found.push(foreign);
        foreign = undefined;
        if (kind !== severity) continue;
        const message = translateCompilerMessage(text.replace(/ \[-W[\w+-]+(?:,.*?)?\]$/, ''));
        const error = {
            id: 'Clang',
            line: Number(row),
            column: Number(column),
            message: files.length > 1 && file ? `${file.name}: ${message}` : message,
        };
        if (file) found.push({...error, line: error.line + file.offset});
        else foreign = {...error, line: 0, column: 1};
    }
    if (foreign) found.push(foreign);
    // One mistake in a template repeats in every function of the library on the way.
    const located = found.filter(({line}) => line > 0);
    const kept = located.length ? located : found.slice(0, 1).map(error => ({...error, line: 1}));
    return kept.filter(
        (error, index) =>
            kept.findIndex(({line, message}) => line === error.line && message === error.message) === index,
    );
}

function readLinkErrors(log: string): ScriptError[] {
    const names = new Set([...log.matchAll(/undefined symbol: (.+)/g)].map(([, name]) => name));
    const messages = [...names].map(name =>
        name === 'main' || name === '__main_void' || name === '__main_argc_argv'
            ? 'В программе нет функции main.'
            : `Функция ${name} объявлена, но её тела нигде нет.`,
    );
    for (const [, name] of log.matchAll(/duplicate symbol: (.+)/g))
        messages.push(`${name} определено в двух файлах сразу.`);
    if (!messages.length) messages.push(log.trim() || 'Компоновщик не собрал программу.');
    return messages.map(message => ({id: 'wasm-ld', line: 1, column: 1, message}));
}

export function createCpp({clang, readyHeaders}: Compiler, dialect: Dialect) {
    async function build(source: string): Promise<Build> {
        const files = splitFiles(source, dialect);
        const disk: Tree = Object.fromEntries(files.map(({name, text}) => [name, new TextEncoder().encode(text)]));
        const units = files.filter(({name}) => /\.(?:c|cpp)$/.test(name));
        const objects: Tree = {};
        const warnings: ScriptError[] = [];
        if (dialect === 'cpp' && files.length === 1) {
            const missing = findMissingInclude(source);
            if (missing) return {errors: [missing]};
        }
        for (const {name} of units) {
            const ready = dialect === 'cpp' ? readyHeaders() : undefined;
            const output = `${name}.o`;
            const args = [
                ...compileArguments(dialect),
                '-Wall',
                '-Wextra',
                '-fno-caret-diagnostics',
                '-fno-diagnostics-show-option',
                ...(ready ? ['-include-pch', 'ready.pch'] : []),
                '-emit-obj',
                '-main-file-name',
                name,
                '-o',
                output,
                '-x',
                dialect === 'cpp' ? 'c++' : 'c',
                name,
            ];
            const {files: result, log} = await runTool(clang, args, {...disk, ...ready});
            if (!result) {
                const errors = readDiagnostics(log, files, 'error');
                return {errors: errors.length ? errors : [{id: 'Clang', line: 1, column: 1, message: log.trim()}]};
            }
            warnings.push(...readDiagnostics(log, files, 'warning'));
            objects[output] = result[output];
        }
        const {files: linked, log} = await runTool(clang, linkArguments(Object.keys(objects), 'program.wasm'), objects);
        if (!linked) return {errors: readLinkErrors(log)};
        return {program: await WebAssembly.compile(linked['program.wasm'] as Uint8Array<ArrayBuffer>), warnings};
    }

    async function run(
        program: WebAssembly.Module,
        stdin: string,
    ): Promise<Pick<Execution, 'outcome' | 'fullStdout' | 'stderr'>> {
        let stdout = '';
        let stderr = '';
        let lines = 0;
        let overflow = false;
        const wasi = createWasi({
            stdin,
            write(text, isError) {
                if (isError) stderr += text;
                else stdout += text;
                lines += text.split('\n').length - 1;
                if (lines > maxProducedLines || stdout.length + stderr.length > maxProducedLength) {
                    overflow = true;
                    throw new Error(overflowMessage);
                }
            },
        });
        const instance = await WebAssembly.instantiate(program, wasi.imports(program));
        let outcome: Execution['outcome'] = 'completed';
        try {
            const code = wasi.start(instance);
            if (code) {
                outcome = 'runtime-error';
                stderr += `Программа завершилась с кодом ${code}.\n`;
            }
            if (/^rdlearn:/m.test(stderr)) outcome = 'runtime-error';
        } catch (error) {
            outcome = 'runtime-error';
            const isDeep =
                error instanceof RangeError || /memory access out of bounds|call stack|recursion/i.test(String(error));
            if (overflow) stderr += overflowMessage;
            else if (isDeep) stderr += recursionMessage;
            else if (!stderr) stderr = stoppedMessage;
        }
        // A terminal starts the next line itself; a forgotten last end of line is not worth an error.
        const fullStdout = stdout && !stdout.endsWith('\n') ? `${stdout}\n` : stdout;
        return {outcome, fullStdout, stderr: translateProgramErrors(stderr)};
    }

    return async (source: string, stdin = ''): Promise<Execution> => {
        const built = await build(source);
        if ('errors' in built) {
            const diagnostics = built.errors.map(error => ({
                ...error,
                message: capOutput(error.message, maxStderrLength),
                severity: 'Error',
            }));
            return {outcome: 'compile-error', stdout: '', fullStdout: '', stderr: '', diagnostics};
        }
        const {outcome, fullStdout, stderr} = await run(built.program, stdin);
        return {
            outcome,
            fullStdout,
            stdout: capOutput(fullStdout, maxStdoutLength),
            stderr: capOutput(stderr, maxStderrLength),
            diagnostics: built.warnings.map(warning => ({...warning, severity: 'Warning'})),
        };
    };
}
