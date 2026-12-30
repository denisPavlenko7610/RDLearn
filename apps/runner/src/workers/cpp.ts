import {
    compileArguments,
    linkArguments,
    threadArguments,
    usesThreads,
    type Dialect,
} from '../../../../packages/cpp-kit/arguments.ts';
import {runTool, type Compiler} from '../../../../packages/cpp-kit/clang.ts';
import type {Tree} from '../../../../packages/cpp-kit/resources.ts';
import type {Execution} from './check.ts';
import {translateCompilerMessage, translateProgramErrors} from './cpp-messages.ts';
import {createThreads, findOwnVariable, OutdatedBrowser} from './cpp-threads.ts';
import {findMissingInclude} from './missing-include.ts';
import {capOutput, maxProducedLength, maxProducedLines, maxStderrLength, maxStdoutLength} from './output-cap.ts';
import type {ScriptError} from './script-worker.ts';
import {splitFiles, type SourceFile} from './source-files.ts';
import {prepareUnreal, usesUnreal} from './unreal.ts';
import {createWasi} from './wasi.ts';

type Build = {program: WebAssembly.Module; warnings: ScriptError[]} | {errors: ScriptError[]};

const overflowMessage = 'Слишком много строк или символов в выводе.';
const recursionMessage = 'Программа исчерпала стек. Частая причина: функция вызывает саму себя и не останавливается.';
const stoppedMessage = 'Программа остановилась с ошибкой.';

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
            : name === 'PlayLevel(UWorld*)'
              ? 'Нет функции PlayLevel(UWorld* World): с неё начинается уровень урока.'
              : `Функция ${name} объявлена, но её тела нигде нет.`,
    );
    for (const [, name] of log.matchAll(/duplicate symbol: (.+)/g))
        messages.push(`${name} определено в двух файлах сразу.`);
    if (!messages.length) messages.push(log.trim() || 'Компоновщик не собрал программу.');
    return messages.map(message => ({id: 'wasm-ld', line: 1, column: 1, message}));
}

/** The learner sees one text, so a line of `door.cpp` becomes a line of the whole text. */
function useWholeLines(stderr: string, files: SourceFile[]): string {
    const move = (match: string, name: string, middle: string, line: string) => {
        const file = files.find(item => item.name === name);
        return file ? `${name}${middle}${Number(line) + file.offset}` : match;
    };
    return stderr
        .replace(/([\w-]+\.(?:hpp|h|cpp|c))(:)(\d+)(?=:\d+: runtime error)/g, move)
        .replace(/([\w-]+\.(?:hpp|h|cpp|c))(\] \[Line: |: [^:\n]*: )(\d+)(?=[\])])/g, move);
}

export function createCpp({clang, readyHeaders}: Compiler, dialect: Dialect, openEngine?: () => Promise<Tree>) {
    /** Compiles one file; the answer is its object file or the errors. */
    async function compile(args: string[], name: string, disk: Tree, files: SourceFile[], warnings: ScriptError[]) {
        const output = `${name}.o`;
        const {files: result, log} = await runTool(
            clang,
            [
                args[0],
                ...['-cc1', '-Wall', '-Wextra', '-fno-caret-diagnostics', '-fno-diagnostics-show-option'],
                ...args.slice(2),
                ...['-emit-obj', '-main-file-name', name, '-o', output],
                ...['-x', dialect === 'cpp' ? 'c++' : 'c', name],
            ],
            disk,
        );
        if (result) {
            warnings.push(...readDiagnostics(log, files, 'warning'));
            return {object: result[output] as Uint8Array};
        }
        const errors = readDiagnostics(log, files, 'error');
        return {errors: errors.length ? errors : [{id: 'Clang', line: 1, column: 1, message: log.trim()}]};
    }

    async function link(args: string[], objects: Tree, warnings: ScriptError[]): Promise<Build> {
        const {files, log} = await runTool(clang, args, objects);
        if (!files) return {errors: readLinkErrors(log)};
        return {program: await WebAssembly.compile(files['program.wasm'] as Uint8Array<ArrayBuffer>), warnings};
    }

    async function buildUnreal(files: SourceFile[], engine: Tree): Promise<Build> {
        const name = 'all-files.cpp';
        const unit = prepareUnreal(files, engine, name);
        if (unit.errors.length) {
            const errors = unit.errors.map(({file, line, message}) => {
                const offset = files.find(({name}) => name === file)?.offset ?? 0;
                return {id: 'UHT', line: line + offset, column: 1, message: `${file}: ${message}`};
            });
            return {errors};
        }
        const warnings: ScriptError[] = [];
        const {object, errors} = await compile(unit.compile, name, unit.disk, files, warnings);
        if (errors) return {errors};
        return link(unit.link('lesson.o', 'program.wasm'), {...engine, 'lesson.o': object}, warnings);
    }

    async function build(source: string, files: SourceFile[]): Promise<Build> {
        if (openEngine && dialect === 'cpp' && usesUnreal(source)) return buildUnreal(files, await openEngine());
        const disk: Tree = Object.fromEntries(files.map(({name, text}) => [name, new TextEncoder().encode(text)]));
        const objects: Tree = {};
        const warnings: ScriptError[] = [];
        if (dialect === 'cpp' && files.length === 1) {
            const missing = findMissingInclude(source);
            if (missing) return {errors: [missing]};
        }
        const isThreaded = usesThreads(source);
        const shared = isThreaded && findOwnVariable(source);
        if (shared) return {errors: [shared]};
        for (const {name} of files.filter(({name}) => /\.(?:c|cpp)$/.test(name))) {
            const ready = dialect === 'cpp' ? readyHeaders() : undefined;
            const args = [
                ...compileArguments(dialect),
                ...(isThreaded ? threadArguments : []),
                ...(ready ? ['-include-pch', 'ready.pch'] : []),
            ];
            const {object, errors} = await compile(args, name, {...disk, ...ready}, files, warnings);
            if (errors) return {errors};
            objects[`${name}.o`] = object;
        }
        return link(linkArguments(Object.keys(objects), 'program.wasm'), objects, warnings);
    }

    async function run(
        program: WebAssembly.Module,
        stdin: string,
        files: SourceFile[],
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
        const threads = createThreads(program);
        let outcome: Execution['outcome'] = 'completed';
        try {
            const imports = {...wasi.imports(program), ...threads.imports()};
            const instance = await WebAssembly.instantiate(program, imports);
            const code = await wasi.start(instance, () => threads.start(instance));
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
            else if (error instanceof OutdatedBrowser) stderr += error.message;
            else if (isDeep) stderr += recursionMessage;
            else if (!stderr) stderr = stoppedMessage;
        }
        // A terminal starts the next line itself; a forgotten last end of line is not worth an error.
        const fullStdout = stdout && !stdout.endsWith('\n') ? `${stdout}\n` : stdout;
        return {outcome, fullStdout, stderr: translateProgramErrors(useWholeLines(stderr, files))};
    }

    return async (source: string, stdin = ''): Promise<Execution> => {
        const files = splitFiles(source, dialect);
        const built = await build(source, files);
        if ('errors' in built) {
            const diagnostics = built.errors.map(error => ({
                ...error,
                message: capOutput(error.message, maxStderrLength),
                severity: 'Error',
            }));
            return {outcome: 'compile-error', stdout: '', fullStdout: '', stderr: '', diagnostics};
        }
        const {outcome, fullStdout, stderr} = await run(built.program, stdin, files);
        return {
            outcome,
            fullStdout,
            stdout: capOutput(fullStdout, maxStdoutLength),
            stderr: capOutput(stderr, maxStderrLength),
            diagnostics: built.warnings.map(warning => ({...warning, severity: 'Warning'})),
        };
    };
}
