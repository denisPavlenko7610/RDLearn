import type TS from 'typescript-browser';
import type {createJavaScript} from './javascript.ts';
import type {Interpreter, ScriptError} from './script-worker.ts';
import {readSourceMap, type Place} from './source-map.ts';

const fileName = '/solution.ts';
const environmentName = '/environment.d.ts';
/** What the runner gives to a program besides the language itself, see javascript-prelude.ts. */
const environment = `
interface Console {
    log(...values: unknown[]): void;
    info(...values: unknown[]): void;
    debug(...values: unknown[]): void;
    warn(...values: unknown[]): void;
    error(...values: unknown[]): void;
}
declare const console: Console;
declare function setTimeout<Args extends unknown[]>(action: (...args: Args) => void, delay?: number, ...args: Args): number;
declare function setInterval<Args extends unknown[]>(action: (...args: Args) => void, delay?: number, ...args: Args): number;
declare function clearTimeout(id: number | undefined): void;
declare function clearInterval(id: number | undefined): void;
declare function queueMicrotask(action: () => void): void;
`;
const maxErrors = 10;

type Compiled = {errors: ScriptError[]} | {code: string; findPlace: (place: Place) => Place};

function createCompiler(ts: typeof TS, lib: Readonly<Record<string, string>>, libName: string) {
    const options: TS.CompilerOptions = {
        strict: true,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleDetection: ts.ModuleDetectionKind.Force,
        lib: [libName],
        types: [],
        sourceMap: true,
        newLine: ts.NewLineKind.LineFeed,
    };
    // The library is parsed once: later checks take a fraction of the first one.
    const parsed = new Map<string, TS.SourceFile>();
    let previous: TS.Program | undefined;

    return (source: string): Compiled => {
        const readText = (name: string) =>
            name === fileName ? source : name === environmentName ? environment : lib[name.replace('/', '')];
        const written = new Map<string, string>();
        const host: TS.CompilerHost = {
            getSourceFile: (name, version) => {
                const known = name === fileName ? undefined : parsed.get(name);
                if (known) return known;
                const text = readText(name);
                if (text === undefined) return undefined;
                const file = ts.createSourceFile(name, text, version);
                if (name !== fileName) parsed.set(name, file);
                return file;
            },
            getDefaultLibFileName: () => `/${libName}`,
            getDefaultLibLocation: () => '/',
            writeFile: (name, text) => written.set(name, text),
            getCurrentDirectory: () => '/',
            getCanonicalFileName: name => name,
            useCaseSensitiveFileNames: () => true,
            getNewLine: () => '\n',
            fileExists: name => readText(name) !== undefined,
            readFile: readText,
        };
        const program = ts.createProgram([environmentName, fileName], options, host, previous);
        previous = program;

        const file = program.getSourceFile(fileName);
        const syntax = program.getSyntacticDiagnostics(file);
        // Broken syntax makes the types nonsense, so its errors go alone.
        const found = syntax.length ? syntax : program.getSemanticDiagnostics(file);
        if (found.length) {
            return {
                errors: found.slice(0, maxErrors).map(({code, messageText, start = 0}) => {
                    const {line, character} = ts.getLineAndCharacterOfPosition(file!, start);
                    return {
                        id: `TS${code}`,
                        message: ts.flattenDiagnosticMessageText(messageText, '\n'),
                        line: line + 1,
                        column: character + 1,
                    };
                }),
            };
        }
        program.emit(file);
        const {mappings} = JSON.parse(written.get('/solution.js.map')!) as {mappings: string};
        return {code: written.get('/solution.js')!, findPlace: readSourceMap(mappings)};
    };
}

/** Checks the types first and runs the program as JavaScript only without errors. */
export function createTypeScript(
    ts: typeof TS,
    lib: Readonly<Record<string, string>>,
    libName: string,
    runJavaScript: ReturnType<typeof createJavaScript>,
): Interpreter {
    const compile = createCompiler(ts, lib, libName);
    compile('');
    return async (source, write) => {
        const compiled = compile(source);
        if ('errors' in compiled) return {outcome: 'compile-error', errors: compiled.errors};
        return runJavaScript(compiled.code, write, compiled.findPlace);
    };
}
