import './frame/style.css';
import AspNetWorker from './workers/aspnet.worker?worker';
import CWorker from './workers/c.worker?worker';
import CppWorker from './workers/cpp.worker?worker';
import FastApiWorker from './workers/fastapi.worker?worker';
import RuntimeWorker from './workers/runtime.worker?worker';
import JavaScriptWorker from './workers/javascript.worker?worker';
import LuaWorker from './workers/lua.worker?worker';
import LuauWorker from './workers/luau.worker?worker';
import PandasWorker from './workers/pandas.worker?worker';
import PythonWorker from './workers/python.worker?worker';
import PostgresWorker from './workers/postgres.worker?worker';
import SqlWorker from './workers/sql.worker?worker';
import TypeScriptWorker from './workers/typescript.worker?worker';
import {isSourceWithinLimit} from './frame/source-limit';
import {
    isRunnerRequest,
    runnerChannel,
    type RunnerLanguage,
    type RunnerReply,
} from '../../../packages/runner-protocol/protocol.ts';
import {isWorkerLifecycleMessage, isWorkerResult} from './workers/protocol';

const appOrigin = import.meta.env.VITE_APP_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');
const startupTimeoutMs = 120_000;

const workers: Record<RunnerLanguage, new () => Worker> = {
    c: CWorker,
    cpp: CppWorker,
    csharp: RuntimeWorker,
    aspnet: AspNetWorker,
    python: PythonWorker,
    fastapi: FastApiWorker,
    pandas: PandasWorker,
    lua: LuaWorker,
    luau: LuauWorker,
    javascript: JavaScriptWorker,
    postgres: PostgresWorker,
    sql: SqlWorker,
    typescript: TypeScriptWorker,
};

let worker: Worker | undefined;
/** A page works with one language; only its runtime is downloaded. */
let language: RunnerLanguage = 'csharp';
let ready = false;
let parentStorageBlocked = false;
let activeId: string | undefined;
let startupTimer: number | undefined;

function report(message: RunnerReply) {
    parent.postMessage({...message, channel: runnerChannel}, appOrigin);
}

function bootWorker() {
    worker?.terminate();
    window.clearTimeout(startupTimer);
    ready = false;
    report({type: 'loading'});

    const current = new workers[language]();
    worker = current;

    const fail = (event?: Event) => {
        if (worker !== current) return;
        if (import.meta.env.DEV && event instanceof ErrorEvent) {
            console.error('[RDLearn runner worker error]', {
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error instanceof Error
                    ? `${event.error.name}: ${event.error.message}\n${event.error.stack ?? ''}`
                    : event.error,
            });
        }
        window.clearTimeout(startupTimer);
        current.terminate();
        worker = undefined;
        ready = false;
        const id = activeId;
        activeId = undefined;
        if (id) report({type: 'failure', id, message: 'Ошибка среды выполнения.'});
        report({type: 'startup-failure'});
    };

    startupTimer = window.setTimeout(fail, startupTimeoutMs);
    current.onerror = fail;
    current.onmessage = ({data}: MessageEvent<unknown>) => {
        if (worker !== current) return;
        if (isWorkerLifecycleMessage(data) && data.type === 'startup-ready') {
            window.clearTimeout(startupTimer);
            ready = true;
            report({type: 'ready', parentStorageBlocked});
        } else if (isWorkerLifecycleMessage(data) && data.type === 'startup-failure') {
            fail();
        } else if (activeId && typeof data === 'object' && data !== null && 'id' in data && data.id === activeId) {
            const activeRequestId = activeId;
            activeId = undefined;
            if (isWorkerResult(data)) {
                report({...data, type: 'result'});
                if (data.restartRequired) bootWorker();
            } else
                report({
                    type: 'failure',
                    id: activeRequestId,
                    message: 'Некорректный ответ среды выполнения.',
                });
        }
    };
}

window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== parent || event.origin !== appOrigin) return;
    if (!isRunnerRequest(event.data)) return;
    const message = event.data;

    if (message.type === 'hello') {
        try {
            void parent.localStorage.length;
        } catch {
            parentStorageBlocked = true;
        }
        const requested = message.language ?? 'csharp';
        const changed = requested !== language;
        language = requested;
        if (!worker || changed) bootWorker();
        else if (ready) report({type: 'ready', parentStorageBlocked});
        else report({type: 'loading'});
        return;
    }
    if (message.type === 'cancel') {
        if (activeId && activeId === message.id) {
            activeId = undefined;
            bootWorker();
            report({type: 'cancelled', id: message.id});
        }
        return;
    }
    if (message.type !== 'run' && message.type !== 'check') return;
    if (typeof message.id !== 'string') return;
    if (!isSourceWithinLimit(message.source)) {
        report({
            type: 'failure',
            id: message.id,
            message: 'Запрос слишком большой или некорректный.',
        });
        return;
    }
    if (!worker || !ready || activeId) {
        report({type: 'failure', id: message.id, message: 'Среда выполнения пока недоступна.'});
        return;
    }
    activeId = message.id;
    worker.postMessage({
        id: message.id,
        action: message.type,
        source: message.source,
        stdin: message.stdin,
        database: message.database,
        tests: message.tests,
    });
});
