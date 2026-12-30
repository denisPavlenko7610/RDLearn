import {
    newQuickJSWASMModuleFromVariant,
    newVariant,
    type QuickJSContext,
    type QuickJSHandle,
    type QuickJSSyncVariant,
} from 'quickjs-emscripten-core';
import {testKit, testKitNames} from '../../../../packages/test-kit/test-kit.ts';
import {javascriptPrelude} from './javascript-prelude.ts';
import type {ScriptResult} from './script-worker.ts';
import type {Place} from './source-map.ts';

const fileName = 'solution.js';
const memoryLimit = 32 * 1024 * 1024;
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

function describeError(context: QuickJSContext, handle: QuickJSHandle, findPlace: (place: Place) => Place): ScriptResult {
    const error: unknown = context.dump(handle);
    if (typeof error !== 'object' || error === null || !('message' in error)) {
        return {outcome: 'runtime-error', message: `Uncaught ${typeof error === 'object' ? JSON.stringify(error) : String(error)}`};
    }
    const {name = 'Error', message, stack = '', fileName: origin} = error as Record<string, string | undefined>;
    const [, stackLine, stackColumn] = stack.match(/solution\.js:(\d+)(?::(\d+))?/) ?? [];
    const {line, column} = stackLine
        ? findPlace({line: Number(stackLine), column: Number(stackColumn ?? 1)})
        : {line: undefined, column: undefined};
    if (name === 'SyntaxError' && origin === fileName) {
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
        return {outcome: 'runtime-error', message: `Программе не хватило памяти: доступно 32 МБ.${place}`};
    }
    if (message?.startsWith('could not load module')) {
        return {outcome: 'runtime-error', message: 'Импорт модулей здесь не работает: весь код пишется в одном файле.'};
    }
    return {outcome: 'runtime-error', message: `${name}: ${message}${place}`};
}

/** Every run gets its own copy of QuickJS: running out of memory or stack leaves the old one damaged. */
export function createJavaScript(variant: QuickJSSyncVariant, wasmModule: WebAssembly.Module) {
    const compiled = newVariant(variant, {wasmModule});

    return async (
        source: string,
        write: (line: string, isError?: boolean) => void,
        /** Compiled code tells where its lines come from. */
        findPlace: (place: Place) => Place = place => place,
    ): Promise<ScriptResult> => {
        const quickjs = await newQuickJSWASMModuleFromVariant(compiled);
        const runtime = quickjs.newRuntime();
        runtime.setMemoryLimit(memoryLimit);
        runtime.setMaxStackSize(stackLimit);
        runtime.setModuleLoader(name =>
            name === 'vitest' ? vitestModule : {error: new ReferenceError(`could not load module '${name}'`)},
        );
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

            // A module gives the program top-level await.
            const evaluation = context.evalCode(source, fileName, {type: 'module'});
            if (evaluation.error) return describeError(context, evaluation.error, findPlace);

            for (;;) {
                const jobs = runtime.executePendingJobs();
                if (jobs.error) return describeError(context, jobs.error, findPlace);
                const program = context.getPromiseState(evaluation.value);
                if (program.type === 'rejected') return describeError(context, program.error, findPlace);

                const wait = context.getNumber(context.unwrapResult(context.callFunction(delay, context.undefined)));
                if (wait < 0) {
                    return program.type === 'fulfilled'
                        ? {outcome: 'completed'}
                        : {
                            outcome: 'runtime-error',
                            message: 'Программа остановилась на await: этот Promise никогда не завершится.',
                        };
                }
                if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
                const fired = context.callFunction(fire, context.undefined);
                if (fired.error) return describeError(context, fired.error, findPlace);
            }
        } catch (error) {
            // The browser ran out of stack before QuickJS did: RangeError in Chromium and WebKit, InternalError in Firefox.
            if (error instanceof RangeError || (error instanceof Error && error.name === 'InternalError')) {
                return {outcome: 'runtime-error', message: recursionMessage};
            }
            throw error;
        }
    };
}
