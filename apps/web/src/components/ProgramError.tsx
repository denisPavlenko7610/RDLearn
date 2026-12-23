import type {RunnerResult} from '../learning/language-runner';
import {explainRuntimeError} from '../learning/runtime-error.ts';
import {messages} from '../locales/index.ts';

/** Shows what went wrong in plain words first and keeps the original text available. */
export function ProgramError({result}: {result: RunnerResult}) {
    if (!result.stderr) return null;
    const explanation = result.status === 'runtime-error' ? explainRuntimeError(result.stderr) : null;
    if (!explanation) return <pre className="stderr">{result.stderr}</pre>;
    return (
        <div className="program-error">
            <p>{explanation}</p>
            <details>
                <summary>{messages.practice.errorDetails}</summary>
                <pre className="stderr">{result.stderr}</pre>
            </details>
        </div>
    );
}
