import {useContext, useState} from 'react';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {LessonRunnerContext} from '../useLessonRunner';
import repairs from './ren-repairs.json';

export function RenRepair({lessonId}: {lessonId: string}) {
    const runner = useContext(LessonRunnerContext);
    const repair = repairs[lessonId as keyof typeof repairs];
    const [prediction, setPrediction] = useState('');
    const [source, setSource] = useState(repair?.source ?? '');
    const [started, setStarted] = useState(false);
    if (!repair || !runner) return null;

    const id = 'ren-repair-' + lessonId;
    const running = runner.activeId === id;
    const result = runner.results[id];
    const output = result?.stdout.replaceAll('\r\n', '\n').trimEnd();
    const repaired = result?.status === 'success' && output === repair.expected;

    return (
        <details className="card ren-repair">
            <summary>Сломанное от Рена · необязательно</summary>
            <p>{repair.task}</p>
            <pre><code>{repair.source}</code></pre>
            <label>
                Что программа выведет сейчас?
                <textarea rows={3} readOnly={started} value={prediction} onChange={event => setPrediction(event.target.value)} />
            </label>
            {started && (
                <>
                    <p>После запуска поправь код. Нужный вывод:</p>
                    <pre>{repair.expected}</pre>
                    <label>
                        Код для правки
                        <textarea rows={8} spellCheck={false} value={source}
                                  onChange={event => setSource(event.target.value)} />
                    </label>
                </>
            )}
            <Button disabled={!prediction.trim() || runner.activeId !== null} onClick={() => {
                runner.run(id, source);
                setStarted(true);
            }}>
                {started ? 'Запустить снова' : 'Проверить прогноз'}
            </Button>
            {running && <Button onClick={runner.stop}>Остановить</Button>}
            {running && runner.startupFailed && (
                <Button onClick={runner.retry}>{messages.practice.retryRunner}</Button>
            )}
            <div aria-live="polite">
                {running ? <p>{runner.startupFailed ? messages.practice.runnerLoadError(runner.language) : runner.ready ? 'Выполняется…' : 'Загрузка среды…'}</p> : result && (
                    <>
                        <p>{repaired ? 'Поломка исправлена.' : 'Результат запуска'}</p>
                        <pre>{result.stdout || 'Консоль пуста'}</pre>
                        {result.stderr && <pre>{result.stderr}</pre>}
                        {result.diagnostics.map((diagnostic, index) => <p key={index}>{diagnostic.message}</p>)}
                    </>
                )}
            </div>
        </details>
    );
}
