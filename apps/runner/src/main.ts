import './style.css';
import RuntimeWorker from './runtime.worker?worker';
import PythonWorker from './python.worker?worker';
import {isSourceWithinLimit} from './source-limit';
import {
    isRunnerRequest,
    isWorkerLifecycleMessage,
    isWorkerResult,
    runnerChannel,
    type RunnerLanguage,
} from './protocol';

const appOrigin = import.meta.env.VITE_APP_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');
const channel = runnerChannel;
const startupTimeoutMs = 120_000;

let worker: Worker | undefined;
/** A page works with one language; only its runtime is downloaded. */
let language: RunnerLanguage = 'csharp';
let ready = false;
let parentStorageBlocked = false;
let activeId: string | undefined;
let startupTimer: number | undefined;

function report(type: string, payload: object = {}) {
    parent.postMessage({...payload, channel, type}, appOrigin);
}

function bootWorker() {
    worker?.terminate();
    window.clearTimeout(startupTimer);
    ready = false;
    report('loading');

    const current = language === 'python' ? new PythonWorker() : new RuntimeWorker();
    worker = current;

    const fail = () => {
        if (worker !== current) return;
        window.clearTimeout(startupTimer);
        current.terminate();
        worker = undefined;
        ready = false;
        const id = activeId;
        activeId = undefined;
        if (id) report('failure', {id, message: 'Ошибка среды выполнения.'});
        report('startup-failure');
    };

    startupTimer = window.setTimeout(fail, startupTimeoutMs);
    current.onerror = fail;
    current.onmessage = ({data}: MessageEvent<unknown>) => {
        if (worker !== current) return;
        if (isWorkerLifecycleMessage(data) && data.type === 'startup-ready') {
            window.clearTimeout(startupTimer);
            ready = true;
            report('ready', {parentStorageBlocked});
        } else if (isWorkerLifecycleMessage(data) && data.type === 'startup-failure') {
            fail();
        } else if (activeId && typeof data === 'object' && data !== null && 'id' in data && data.id === activeId) {
            activeId = undefined;
            if (isWorkerResult(data)) {
                report('result', data);
                if (data.restartRequired) bootWorker();
            } else
                report('failure', {
                    id: data.id,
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
        else if (ready) report('ready', {parentStorageBlocked});
        else report('loading');
        return;
    }
    if (message.type === 'cancel') {
        if (activeId && activeId === message.id) {
            activeId = undefined;
            bootWorker();
            report('cancelled', {id: message.id});
        }
        return;
    }
    if (message.type !== 'run' && message.type !== 'check') return;
    if (typeof message.id !== 'string') return;
    if (!isSourceWithinLimit(message.source)) {
        report('failure', {
            id: message.id,
            message: 'Запрос слишком большой или некорректный.',
        });
        return;
    }
    if (!worker || !ready || activeId) {
        report('failure', {id: message.id, message: 'Среда выполнения пока недоступна.'});
        return;
    }
    activeId = message.id;
    worker.postMessage({
        id: message.id,
        action: message.type,
        source: message.source,
        stdin: message.stdin,
        tests: message.tests,
    });
});
