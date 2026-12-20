import './style.css';
import RuntimeWorker from './runtime.worker?worker';

const appOrigin = import.meta.env.VITE_APP_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');
const channel = 'rdlearn-runner-v1';
const startupTimeoutMs = 120_000;
const maxSourceLength = 32_000;

let worker: Worker | undefined;
let ready = false;
let parentStorageBlocked = false;
let activeId: string | undefined;
let startupTimer: number | undefined;

function report(type: string, payload: object = {}) {
  parent.postMessage({ ...payload, channel, type }, appOrigin);
}

function bootWorker() {
  worker?.terminate();
  window.clearTimeout(startupTimer);
  ready = false;
  report('loading');

  const current = new RuntimeWorker();
  worker = current;

  const fail = () => {
    if (worker !== current) return;
    window.clearTimeout(startupTimer);
    current.terminate();
    worker = undefined;
    ready = false;
    const id = activeId;
    activeId = undefined;
    if (id) report('failure', { id, message: 'Ошибка среды выполнения C#.' });
    report('startup-failure');
  };

  startupTimer = window.setTimeout(fail, startupTimeoutMs);
  current.onerror = fail;
  current.onmessage = ({ data }) => {
    if (worker !== current) return;
    if (data?.type === 'startup-ready') {
      window.clearTimeout(startupTimer);
      ready = true;
      report('ready', { parentStorageBlocked });
    } else if (data?.type === 'startup-failure') {
      fail();
    } else if (activeId && data?.id === activeId) {
      activeId = undefined;
      report('result', data);
    }
  };
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== parent || event.origin !== appOrigin) return;
  const message = event.data;
  if (!message || message.channel !== channel) return;

  if (message.type === 'hello') {
    try { void parent.localStorage.length; } catch { parentStorageBlocked = true; }
    if (!worker) bootWorker();
    else if (ready) report('ready', { parentStorageBlocked });
    else report('loading');
    return;
  }
  if (message.type === 'cancel') {
    if (activeId && activeId === message.id) {
      activeId = undefined;
      bootWorker();
      report('cancelled', { id: message.id });
    }
    return;
  }
  if (message.type !== 'run' && message.type !== 'check') return;
  if (typeof message.id !== 'string') return;
  if (typeof message.source !== 'string' || message.source.length > maxSourceLength) {
    report('failure', { id: message.id, message: 'Запрос слишком большой или некорректный.' });
    return;
  }
  if (!worker || !ready || activeId) {
    report('failure', { id: message.id, message: 'Среда C# пока недоступна.' });
    return;
  }
  activeId = message.id;
  worker.postMessage({ id: message.id, action: message.type, source: message.source, tests: message.tests });
});
