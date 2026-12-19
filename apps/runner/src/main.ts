import './style.css';
import RuntimeWorker from './runtime.worker?worker';

const appOrigin = import.meta.env.VITE_APP_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');
let worker: Worker | undefined;
const maxSourceLength = 32_000;
function bootWorker() {
  worker?.terminate();
  worker = new RuntimeWorker();
  worker.onmessage = (event: MessageEvent) => parent.postMessage({ channel: 'rdlearn-runner-v1', type: 'result', ...event.data }, appOrigin);
  worker.onerror = (event) => parent.postMessage({ channel: 'rdlearn-runner-v1', type: 'failure', message: event.message || 'Web Worker failed' }, appOrigin);
}
bootWorker();
window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== parent || event.origin !== appOrigin) return;
  const message = event.data;
  if (!message || message.channel !== 'rdlearn-runner-v1') return;
  if (message.type === 'hello') {
    let parentStorageBlocked = false;
    try { void parent.localStorage.length; } catch { parentStorageBlocked = true; }
    parent.postMessage({ channel: 'rdlearn-runner-v1', type: 'ready', parentStorageBlocked }, appOrigin);
    return;
  }
  if (message.type === 'cancel') {
    bootWorker();
    parent.postMessage({ channel: 'rdlearn-runner-v1', type: 'cancelled', id: message.id }, appOrigin);
    return;
  }
  if (message.type !== 'run' && message.type !== 'check') return;
  if (typeof message.id !== 'string' || typeof message.source !== 'string' || message.source.length > maxSourceLength) {
    parent.postMessage({ channel: 'rdlearn-runner-v1', type: 'failure', id: message.id, message: 'Запрос слишком большой или некорректный.' }, appOrigin);
    return;
  }
  worker?.postMessage({ id: message.id, action: message.type, source: message.source, tests: message.tests });
});


\n