import {
    newQuickJSWASMModuleFromVariant,
    newVariant,
    type QuickJSContext,
    type QuickJSHandle,
    type QuickJSSyncVariant,
} from 'quickjs-emscripten-core';
import {bugLab} from '../../../../packages/test-kit/bug-lab.ts';
import {testKit, testKitNames} from '../../../../packages/test-kit/test-kit.ts';
import {splitFiles} from '../live/files.ts';
import {javascriptPrelude} from './javascript-prelude.ts';
import {createNodeHost, nodePackages, readImports, type NodeKit} from './node-host.ts';
import type {ScriptResult} from './script-worker.ts';
import type {Place} from './source-map.ts';

const fileName = 'solution.js';
const memoryLimit = 32 * 1024 * 1024;
/** The kit of Node.js and its packages are a part of the program too. */
const nodeMemoryLimit = 64 * 1024 * 1024;
/** QuickJS must notice deep recursion before the browser does: its own error can be caught by the program. */
const stackLimit = 256 * 1024;
/** `import {test, expect} from 'vitest'`: names go to the output, the reasons of failures to the errors. */
const vitestModule = `
let passed = 0, failed = 0, skipped = 0;
const kit = ${testKit}(result => {
    if (!result) {
        const parts = [passed && 'прошло ' + passed, failed && 'упало ' + failed, skipped && 'пропущено ' + skipped];
        console.log('Тесты: ' + (parts.filter(Boolean).join(', ') || 'ни одного'));
        return;
    }
    if (result.status === 'passed') passed++;
    else if (result.status === 'failed') failed++;
    else skipped++;
    console.log({passed: '✓ ', failed: '✗ ', skipped: '- '}[result.status] + result.name);
    if (result.message) console.error('✗ ' + result.name + '\\n  ' + result.message);
});
export const {${testKitNames.join(', ')}} = kit;
`;
const recursionMessage = 'RangeError: слишком глубокая рекурсия. Проверь, остановится ли она.';

function describeError(context: QuickJSContext, handle: QuickJSHandle, findPlace: (place: Place) => Place, memory: number): ScriptResult {
    const error: unknown = context.dump(handle);
    if (typeof error !== 'object' || error === null || !('message' in error)) {
        return {outcome: 'runtime-error', message: `Uncaught ${typeof error === 'object' ? JSON.stringify(error) : String(error)}`};
    }
    const {name = 'Error', message, stack = '', fileName: origin} = error as Record<string, string | undefined>;
    const [, stackLine, stackColumn] = stack.match(/(?<![\w:-])(?!rdlearn)[\w-]+\.m?js:(\d+)(?::(\d+))?/) ?? [];
    const {line, column} = stackLine
        ? findPlace({line: Number(stackLine), column: Number(stackColumn ?? 1)})
        : {line: undefined, column: undefined};
    if (name === 'SyntaxError' && /^[\w-]+\.m?js$/.test(origin ?? '')) {
        return {
            outcome: 'compile-error',
            message: `${name}: ${message}`,
            line: line ?? 1,
            column: column ?? 1,
        };
    }
    const place = line ? `\nСтрока ${line}${stackColumn ? `, столбец ${column}` : ''}` : '';
    if (name === 'InternalError' && message === 'stack overflow') {
        return {outcome: 'runtime-error', message: recursionMessage + place};
    }
    if (name === 'InternalError' && message === 'out of memory') {
        return {outcome: 'runtime-error', message: `Программе не хватило памяти: доступно ${memory} МБ.${place}`};
    }
    if (message?.startsWith('could not load module')) {
        const [, module = ''] = /'([^']+)'/.exec(message) ?? [];
        return {
            outcome: 'runtime-error',
            message: module.startsWith('.') || /\.m?js$/.test(module)
                ? `Файла ${module} здесь нет. Начни его строкой "// ${module.replace(/^.*\//, '')}".`
                : `Модуля ${module} в браузере нет. Работают модули node:… и ${Object.keys(nodePackages).join(', ')}.`,
        };
    }
    return {outcome: 'runtime-error', message: `${name}: ${message}${place}`};
}

/** An error keeps its line in the whole text, whatever file it is in. */
function placeFile({firstLine, source}: {firstLine: number; source: string}, name: string) {
    const folder = '/home/user/app';
    const meta = {dirname: folder, filename: `${folder}/${name}`, url: `file://${folder}/${name}`, main: name === 'app.js'};
    const text = source.replace(/\bimport\.meta\.(dirname|filename|url|main)\b/g, (_, key: keyof typeof meta) => JSON.stringify(meta[key]));
    return '\n'.repeat(firstLine) + text;
}

/** Every run gets its own copy of QuickJS: running out of memory or stack leaves the old one damaged. */
export function createJavaScript(variant: QuickJSSyncVariant, wasmModule: WebAssembly.Module, nodeKit?: NodeKit) {
    const compiled = newVariant(variant, {wasmModule});
    /** The kit is read once for the whole life of the page. */
    const scripts = new Map<string, Promise<string>>();
    const readScript = (name: string) => {
        if (!scripts.has(name)) scripts.set(name, nodeKit!.read(name));
        return scripts.get(name)!;
    };

    return async (
        source: string,
        write: (line: string, isError?: boolean) => void,
        /** Compiled code tells where its lines come from. */
        findPlace: (place: Place) => Place = place => place,
    ): Promise<ScriptResult> => {
        const {isNode, packages, hasDatabase} = nodeKit ? readImports(source) : {isNode: false, packages: [], hasDatabase: false};
        const [quickjs, sqlite, ...texts] = await Promise.all([
            newQuickJSWASMModuleFromVariant(compiled),
            hasDatabase ? nodeKit!.sqlite() : undefined,
            ...(isNode ? ['core', ...packages] : []).map(readScript),
        ]);
        const files = /\b(?:from|import)\s*\(?\s*['"`]\.\//.test(source) ? splitFiles(source, fileName) : [];
        const [mainFile = {firstLine: 0, source}, ...otherFiles] = files;
        const modules = new Map(otherFiles.map(file => [file.name, placeFile(file, file.name)]));
        packages.forEach((name, index) => {
            modules.set(`package:${name}`, texts[index + 1]);
            modules.set(name, `import value from 'package:${name}'; export default value; export const {${nodePackages[name].join(', ')}} = value;`);
        });
        const runtime = quickjs.newRuntime();
        const limit = isNode ? nodeMemoryLimit : memoryLimit;
        let isExit = false;
        let handleError: QuickJSHandle | undefined;
        /** Ends the run, unless the program itself listens to `uncaughtException`. */
        const fail = (context: QuickJSContext, handle: QuickJSHandle): ScriptResult | undefined => {
            const handled = handleError && context.callFunction(handleError, context.undefined, handle);
            if (isExit) return {outcome: 'completed'};
            if (handled?.error) return describeError(context, handled.error, findPlace, limit / 1024 / 1024);
            if (handled && context.dump(handled.value) === true) return undefined;
            return describeError(context, handle, findPlace, limit / 1024 / 1024);
        };
        runtime.setMemoryLimit(limit);
        runtime.setMaxStackSize(stackLimit);
        let nodeNames: Record<string, string[]> = {};
        runtime.setModuleLoader(name => {
            if (name === 'vitest') return vitestModule;
            if (name === 'bug-lab') return bugLab;
            const module = name.replace(/^node:/, '');
            if (Object.hasOwn(nodeNames, module)) {
                return `const value = globalThis[Symbol.for('rdlearn.node')][${JSON.stringify(module)}]; export default value; export const {${nodeNames[module].join(', ')}} = value;`;
            }
            return modules.get(name) ?? {error: new ReferenceError(`could not load module '${name}'`)};
        });
        const context = runtime.newContext();
        let stopped = false;
        // Unlike an exception, an interrupt cannot be caught by the program.
        runtime.setInterruptHandler(() => stopped);

        const writeLine = context.newFunction('write', (text, isError) => {
            try {
                write(context.getString(text), context.dump(isError) === true);
            } catch (error) {
                stopped = true;
                throw error;
            }
        });
        const host = createNodeHost(
            sqlite,
            () => {
                stopped = isExit = true;
            },
            () => {
                const {memory_used_size: used, malloc_size: total} = context.dump(runtime.computeMemoryUsage()) as Record<string, number>;
                return {used, total};
            },
        );
        const promiseState = context.newFunction('promiseState', promise => {
            const state = context.getPromiseState(promise);
            const reply = context.newObject();
            context.setProp(reply, 'type', context.newString(state.type));
            if (state.type === 'fulfilled') context.setProp(reply, 'value', state.value);
            if (state.type === 'rejected') context.setProp(reply, 'value', state.error);
            return reply;
        });

        try {
            const prelude = context.unwrapResult(context.evalCode(javascriptPrelude, 'rdlearn.js'));
            const timers = context.unwrapResult(context.callFunction(prelude, context.undefined, writeLine, promiseState));
            const delay = context.getProp(timers, 'delay');
            const fire = context.getProp(timers, 'fire');

            const tick = context.getProp(timers, 'tick');
            let finish: QuickJSHandle | undefined;
            if (isNode) {
                const ask = context.newFunction('ask', (name, values) => context.newString(host.ask(context.getString(name), context.getString(values))));
                const node = context.getProp(timers, 'node');
                context.setProp(node, 'ask', ask);
                context.setProp(context.global, context.unwrapResult(context.evalCode("Symbol.for('rdlearn.host')")), node);
                const kit = context.getProp(context.unwrapResult(context.evalCode(texts[0], 'rdlearn-node.js', {type: 'module'})), 'default');
                nodeNames = JSON.parse(context.getString(context.getProp(kit, 'names'))) as Record<string, string[]>;
                finish = context.getProp(kit, 'finish');
                handleError = context.getProp(kit, 'handleError');
            }
            const call = (action: QuickJSHandle) => {
                const result = context.callFunction(action, context.undefined);
                return result.error ? {error: isExit ? undefined : result.error} : {isTrue: context.dump(result.value) === true};
            };

            // A module gives the program top-level await.
            const evaluation = context.evalCode(placeFile(mainFile, 'app.js'), fileName, {type: 'module'});
            if (isExit) return {outcome: 'completed'};
            if (evaluation.error) {
                const end = fail(context, evaluation.error);
                if (end) return end;
            }
            const getProgram = () => (evaluation.error ? undefined : context.getPromiseState(evaluation.value));

            // Node.js runs process.nextTick before promises, unless a top-level await has made the module a promise itself.
            if (getProgram()?.type !== 'pending') {
                const ticks = call(tick);
                if (isExit) return {outcome: 'completed'};
                const end = ticks.error && fail(context, ticks.error);
                if (end) return end;
            }
            let isFailed = false;
            for (;;) {
                for (let isBusy = true; isBusy; ) {
                    const jobs = runtime.executePendingJobs();
                    if (isExit) return {outcome: 'completed'};
                    const failedJob = jobs.error && fail(context, jobs.error);
                    if (failedJob) return failedJob;
                    const ticks = call(tick);
                    if (isExit) return {outcome: 'completed'};
                    const end = ticks.error && fail(context, ticks.error);
                if (end) return end;
                    isBusy = ticks.isTrue === true;
                }
                const program = getProgram();
                if (program?.type === 'rejected' && !isFailed) {
                    isFailed = true;
                    const end = fail(context, program.error);
                    if (end) return end;
                }

                const wait = context.getNumber(context.unwrapResult(context.callFunction(delay, context.undefined)));
                if (wait < 0) {
                    const finished = finish && call(finish);
                    if (finished?.error) return describeError(context, finished.error, findPlace, limit / 1024 / 1024);
                    return program?.type !== 'pending'
                        ? {outcome: 'completed'}
                        : {
                            outcome: 'runtime-error',
                            message: 'Программа остановилась на await: этот Promise никогда не завершится.',
                        };
                }
                if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
                for (const action of [fire, tick]) {
                    const result = call(action);
                    if (isExit) return {outcome: 'completed'};
                    const end = result.error && fail(context, result.error);
                    if (end) return end;
                }
            }
        } catch (error) {
            // The browser ran out of stack before QuickJS did: RangeError in Chromium and WebKit, InternalError in Firefox.
            if (error instanceof RangeError || (error instanceof Error && error.name === 'InternalError')) {
                return {outcome: 'runtime-error', message: recursionMessage};
            }
            throw error;
        } finally {
            host.close();
        }
    };
}
