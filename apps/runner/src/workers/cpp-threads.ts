import {hideTexts} from './missing-include.ts';
import type {ScriptError} from './script-worker.ts';

/** TypeScript does not know yet how a program of WebAssembly waits for a promise. */
type WaitingWebAssembly = typeof WebAssembly & {
    Suspending?: new (call: (...values: number[]) => Promise<void>) => WebAssembly.ImportValue;
    promising(call: WebAssembly.ExportValue): (...values: number[]) => Promise<number>;
};
const engine = WebAssembly as WaitingWebAssembly;

export class OutdatedBrowser extends Error {
    override message =
        'Потоки C++ работают в свежих браузерах: Chrome и Edge 137, Firefox 153, Safari 27 и новее. Обнови браузер и запусти ещё раз.';
}

/**
 * Stacks for the threads of one program: see packages/cpp-kit/runtime/threads.cpp. A thread that gives its turn away
 * waits for a promise, and the browser keeps its stack. Only one thread works at a time.
 */
export function createThreads(program: WebAssembly.Module) {
    const own = WebAssembly.Module.imports(program).filter(({module}) => module === 'rdlearn');
    const isThreaded = own.some(({name}) => name === 'threads');
    const waiting = new Map<number, () => void>();
    let instance: WebAssembly.Instance;
    let fail: (error: unknown) => void;
    const failure = new Promise<never>((_, reject) => (fail = reject));

    function wake(thread: number): void {
        const resume = waiting.get(thread);
        waiting.delete(thread);
        if (resume) resume();
        else engine.promising(instance.exports.rdlearn_thread)(thread).then(wake, fail);
    }

    const switchThread = (from: number, to: number) =>
        new Promise<void>(resume => {
            waiting.set(from, resume);
            wake(to);
        });

    return {
        imports(): WebAssembly.Imports {
            if (isThreaded && !engine.Suspending) throw new OutdatedBrowser();
            const canWait = isThreaded && engine.Suspending;
            return {rdlearn: {switch: canWait ? new canWait(switchThread) : () => {}, threads() {}}};
        },
        /** A program without threads keeps the usual stack, which is deeper. */
        async start(started: WebAssembly.Instance): Promise<void> {
            instance = started;
            const {_start: main} = instance.exports;
            if (isThreaded) await Promise.race([engine.promising(main)(), failure]);
            else (main as () => void)();
        },
    };
}

/** All threads of a lesson share one copy of such a variable, so the program would give a wrong answer. */
export function findOwnVariable(source: string): ScriptError | undefined {
    const before = hideTexts(source).split(/\bthread_local\b/);
    if (before.length === 1) return undefined;
    const lines = before[0].split('\n');
    return {
        id: 'threads',
        line: lines.length,
        column: lines[lines.length - 1].length + 1,
        message: 'thread_local в уроке пока не запускается: здесь все потоки получили бы одну общую переменную.',
    };
}
