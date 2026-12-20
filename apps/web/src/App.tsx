import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createDebouncedSave } from './infrastructure/progress/debounced-save';
import { useProgressDatabase } from './progress-provider';
import { DraftRepository } from './infrastructure/progress/draft-repository';
import './App.css';

type RunnerResult = { id: string; status: string; stdout: string; stderr: string; diagnostics: { id: string; message: string; line: number; column: number; severity: string }[]; tests: { name: string; passed: boolean; expected: number | string; actual: number | string | null; error?: string }[]; durationMs: number };
type RunnerMessage = { channel: string; type: string; id?: string; message?: string } & Partial<RunnerResult>;
const tests = [
  { name: 'positive numbers', left: 19, right: 23, expected: 42 },
  { name: 'zero values', left: 0, right: 0, expected: 0 },
  { name: 'negative values', left: -8, right: 3, expected: -5 },
  { name: 'int minimum', left: -2_147_483_648, right: 0, expected: -2_147_483_648 },
  { name: 'int maximum', left: 2_147_483_647, right: 0, expected: 2_147_483_647 },
  { name: 'opposite int bounds', left: -2_147_483_648, right: 2_147_483_647, expected: -1 },
];
const starterCode = `public static class Solution
{
    public static int Add(int left, int right) => left + right;
}`;
const runnerOrigin = import.meta.env.VITE_RUNNER_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5174' : '');
const draftExerciseId = 'prototype-csharp-add';

function App() {
  const [source, setSource] = useState(starterCode);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle');
  const [result, setResult] = useState<RunnerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [startupFailed, setStartupFailed] = useState(false);
  const [isolated, setIsolated] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const activeRequest = useRef<string | null>(null);
  const progressDatabase = useProgressDatabase();
  const draftRepository = useMemo(() => new DraftRepository(progressDatabase), [progressDatabase]);
  const debouncedSave = useMemo(() => createDebouncedSave(async (draft: {
    source: string;
    onStatus: (status: 'saving' | 'saved' | 'error') => void;
  }) => {
    draft.onStatus('saving');
    try {
      await draftRepository.save(draftExerciseId, 1, draft.source);
      draft.onStatus('saved');
    } catch {
      draft.onStatus('error');
    }
  }), [draftRepository]);

  useEffect(() => {
    let active = true;
    void draftRepository.get(draftExerciseId).then((draft) => {
      if (active && draft) setSource(draft.source);
    }).catch(() => {
      if (active) setSaveStatus('error');
    }).finally(() => {
      if (active) setDraftLoaded(true);
    });
    return () => { active = false; };
  }, [draftRepository]);

  useEffect(() => {
    if (!draftLoaded) return;
    let active = true;
    const cancel = debouncedSave.schedule({
      source,
      onStatus: (status) => { if (active) setSaveStatus(status); },
    });
    return () => {
      active = false;
      cancel();
    };
  }, [debouncedSave, draftLoaded, source]);

  useLayoutEffect(() => {
    const handleMessage = (event: MessageEvent<RunnerMessage>) => {
      if (event.source !== frameRef.current?.contentWindow || event.origin !== runnerOrigin || event.data?.channel !== 'rdlearn-runner-v1') return;
      if (event.data.type === 'loading' || event.data.type === 'startup-failure') {
        setReady(false);
        setStartupFailed(event.data.type === 'startup-failure');
        return;
      }
      if (event.data.type === 'ready') {
        setReady(true);
        setStartupFailed(false);
        setIsolated(Boolean((event.data as RunnerMessage & { parentStorageBlocked?: boolean }).parentStorageBlocked));
        return;
      }
      if (event.data.type === 'result' && event.data.id === activeRequest.current) {
        setResult(event.data as RunnerResult);
        activeRequest.current = null;
        setBusy(false);
      }
      if (event.data.type === 'failure' && activeRequest.current && event.data.id === activeRequest.current) {
        setResult({ id: event.data.id ?? '', status: 'runtime-error', stdout: '', stderr: event.data.message ?? 'Ошибка runner', diagnostics: [], tests: [], durationMs: 0 });
        activeRequest.current = null;
        setBusy(false);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const connectRunner = () => {
    setStartupFailed(false);
    frameRef.current?.contentWindow?.postMessage({ channel: 'rdlearn-runner-v1', type: 'hello' }, runnerOrigin);
  };

  const start = (action: 'run' | 'check') => {
    if (!ready || busy) return;
    const id = crypto.randomUUID();
    activeRequest.current = id;
    setResult(null);
    setBusy(true);
    frameRef.current?.contentWindow?.postMessage({ channel: 'rdlearn-runner-v1', type: action, id, source, tests }, runnerOrigin);
    window.setTimeout(() => {
      if (activeRequest.current !== id) return;
      frameRef.current?.contentWindow?.postMessage({ channel: 'rdlearn-runner-v1', type: 'cancel', id }, runnerOrigin);
      activeRequest.current = null;
      setBusy(false);
      setResult({ id, status: 'timeout', stdout: '', stderr: 'Время выполнения истекло за 30 секунд. Worker остановлен.', diagnostics: [], tests: [], durationMs: 30_000 });
    }, 30_000);
  };

  const stop = () => {
    const id = activeRequest.current;
    if (!id) return;
    frameRef.current?.contentWindow?.postMessage({ channel: 'rdlearn-runner-v1', type: 'cancel', id }, runnerOrigin);
    activeRequest.current = null;
    setBusy(false);
    setResult({ id, status: 'cancelled', stdout: '', stderr: 'Выполнение остановлено пользователем.', diagnostics: [], tests: [], durationMs: 0 });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/"><span className="brand-mark">✦</span><span>RD<span className="brand-accent">Learn</span></span></a>
        <div className="side-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <nav aria-label="Основная навигация">
          {['Обзор', 'Обучение', 'Практика', 'База знаний', 'Мои проекты'].map((label, index) =>
            label === 'Обучение'
              ? <a key={label} className="nav-item" href="/learn"><span className="nav-icon" aria-hidden="true">▤</span>Обучение</a>
              : <button key={label} disabled={label !== 'Практика'} title={label === 'Практика' ? undefined : 'Раздел в разработке'} className={`nav-item ${label === 'Практика' ? 'active' : ''}`}><span className="nav-icon">{['◫', '▤', '⌘', '⌕', '◇'][index]}</span>{label}{label === 'Практика' && <span className="nav-dot" />}</button>
          )}
        </nav>
        <div className="sidebar-spacer" />
        <div className="runtime-card"><div className="runtime-orb">◉</div><div><strong>{ready ? 'Runner готов' : startupFailed ? 'Ошибка загрузки' : 'Загрузка среды C#'}</strong><small>{isolated ? 'Origin изолирован · .NET 10 · Roslyn' : '.NET 10 · Roslyn · WASM'}</small></div><span className={`status-dot ${ready ? 'online' : ''}`} /></div>
        <button className="nav-item muted" disabled title="Настройки в разработке"><span className="nav-icon">⚙</span>Настройки</button>
        <div className="sidebar-foot">Браузерная лаборатория<br/><span>Код выполняется на вашем устройстве</span></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumb">Практика <span>/</span> <strong>C# · основы</strong></div><div className="top-actions"><span className="version-pill"><i /> .NET 10</span><button className="icon-button" aria-label="Сменить тему" disabled title="Смена темы в разработке">◐</button><div className="avatar">RD</div></div></header>
        <section className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> ТЕХНИЧЕСКИЙ ПРОТОТИП <span className="tag">ЭТАП 0</span></div><h1>Песочница C#</h1><p>Скомпилируйте и запустите настоящий C# код прямо в браузере.</p></div><div className="heading-meta"><span className="live-pulse" />Выполнение локально</div></section>

        <section className="workspace-grid">
          <div className="exercise-card panel">
            <div className="card-topline"><span className="task-badge">ЗАДАНИЕ 01</span><span className="difficulty"><i /> Начальный</span></div>
            <h2>Сложи числа</h2>
            <p className="task-copy">Реализуй метод <code>Add</code>, который возвращает сумму двух целых чисел. Проверка включает положительные, нулевые и отрицательные значения.</p>
            <div className="task-divider" />
            <div className="section-caption">ПРОВЕРКИ</div>
            <div className="test-row"><span className="test-icon">✓</span><span>Положительные числа</span><code>19 + 23 → 42</code></div>
            <div className="test-row"><span className="test-icon">✓</span><span>Нулевые значения</span><code>0 + 0 → 0</code></div>
            <div className="test-row"><span className="test-icon">✓</span><span>Отрицательные числа</span><code>-8 + 3 → -5</code></div>
            <div className="test-row"><span className="test-icon">✓</span><span>Границы int</span><code>Min + Max → -1</code></div>
            <div className="hint-card"><span>✦</span><div><strong>Подсказка</strong><p>Оператор <code>+</code> складывает целые числа.</p></div></div>
          </div>

          <div className="editor-panel panel">
            <div className="editor-header"><div className="editor-tabs"><span className="file-icon">C#</span><strong>Solution.cs</strong><span className={`unsaved-dot ${saveStatus === 'saved' ? 'saved' : ''}`} /></div><span className="editor-status">C# · .NET 10</span></div>
            <div className="editor-wrap"><div className="line-numbers" aria-hidden="true">{source.split('\n').map((_, i) => <span key={i}>{i + 1}</span>)}</div><textarea aria-label="Редактор кода C sharp" spellCheck={false} value={source} disabled={!draftLoaded} onChange={(event) => { setSource(event.target.value); setSaveStatus('pending'); }} /></div>
            <div className="editor-footer"><span>{saveStatus === 'pending' || saveStatus === 'saving' ? 'Сохранение…' : saveStatus === 'saved' ? 'Сохранено локально' : saveStatus === 'error' ? 'Не удалось сохранить' : 'Черновик загружается…'}</span><span>{source.length.toLocaleString('ru-RU')} / 32 000</span></div>
            <div className="action-row"><button className="button-secondary" onClick={() => setSource(starterCode)} disabled={busy || !draftLoaded}>Сбросить</button><div className="action-spacer" />{busy ? <button className="button-stop" onClick={stop}><span>■</span> Остановить</button> : <><button className="button-secondary" onClick={() => start('run')} disabled={!ready || !draftLoaded}><span>▶</span> Запустить</button><button className="button-primary" onClick={() => start('check')} disabled={!ready || !draftLoaded}><span>✓</span> Проверить</button></>}</div>
          </div>
        </section>

        <section className="output-panel panel" aria-live="polite"><div className="output-header"><div><span className="terminal-icon">›_</span><strong>Результат</strong></div><span className={`result-state ${result?.status === 'passed' || result?.status === 'success' ? 'success' : ''}`}>{busy ? 'ВЫПОЛНЯЕТСЯ' : result ? result.status.toUpperCase().replace('-', ' ') : 'ОЖИДАНИЕ'}</span></div>
          {!ready && runnerOrigin && <div className="output-empty">
            {startupFailed ? <>Не удалось загрузить среду C#.
              <button className="button-secondary" onClick={connectRunner}>Повторить загрузку</button>
            </> : 'Загрузка среды C#…'}
          </div>}
          {ready && !result && !busy && <div className="output-empty"><span className="prompt">›</span> Нажми «Запустить» или «Проверить», чтобы выполнить код.</div>}
          {busy && <div className="output-empty"><span className="spinner" /> Компиляция Roslyn и запуск в WebAssembly…</div>}
          {result && <div className="result-body">{result.stdout && <pre className="stdout">{result.stdout}</pre>}{result.diagnostics.map((diagnostic, i) => <div className="diagnostic" key={i}><strong>{diagnostic.id}</strong> Строка {diagnostic.line}, столбец {diagnostic.column}: {diagnostic.message}</div>)}{result.tests.map((test) => <div className={`case-result ${test.passed ? 'pass' : 'fail'}`} key={test.name}><span>{test.passed ? '✓' : '×'}</span>{test.name}<code>{test.error ? `ошибка: ${test.error}` : `ожидалось ${test.expected}, получено ${test.actual ?? 'нет результата'}`}</code></div>)}{result.stderr && <pre className="stderr">{result.stderr}</pre>}<div className="duration">{result.durationMs} мс · {result.status}</div></div>}
        </section>
        <footer className="page-footer"><span>RDLearn · браузерная лаборатория</span><span>Код не отправляется на сервер</span></footer>
      </main>
      {runnerOrigin && <iframe ref={frameRef} className="runner-frame" title="Изолированная среда выполнения C#" src={runnerOrigin} onLoad={connectRunner} />}
    </div>
  );
}

export default App;
