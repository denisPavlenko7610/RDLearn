import {useId, useMemo, useState, type FormEvent} from 'react';
import {messages} from '../../locales/index.ts';
import {Button, TextInput} from '../../components/ui';
import {SafeMarkdown} from '../content/SafeMarkdown';
import {readCode, type Algorithm} from './frames.ts';
import {readInput, type InputTexts, type StepsBlock} from './registry.ts';
import {countLevels} from './marks.ts';
import {Scene} from './Scene';
import {StepControls} from './StepControls';
import {useStepper} from './useStepper.ts';
import './visual.css';

const randomBetween = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** Random numbers in the same places; the rest of the input stays. */
function shuffle(algorithm: Algorithm, texts: InputTexts): InputTexts {
    for (let attempt = 0; attempt < 20; attempt++) {
        const next = {...texts};
        for (const field of algorithm.fields) {
            if (field.kind !== 'numbers') continue;
            const length = texts[field.name]!.split(/[\s,;]+/).filter(Boolean).length;
            const values = Array.from({length}, () => randomBetween(field.min, Math.min(field.max, 50)));
            if (algorithm.check && 'problem' in readInput(algorithm, {...next, [field.name]: values.join(' ')}))
                values.sort((a, b) => a - b);
            next[field.name] = values.join(' ');
        }
        if ('input' in readInput(algorithm, next)) return next;
    }
    return texts;
}

function Player({algorithm, texts, hasCode}: StepsBlock) {
    const frames = useMemo(() => {
        const result = readInput(algorithm, texts);
        return 'input' in result ? algorithm.run(result.input) : [];
    }, [algorithm, texts]);
    const code = useMemo(() => readCode(algorithm.code), [algorithm]);
    const levels = useMemo(() => {
        const highest: Record<string, number> = {};
        for (const row of frames.flatMap(frame => frame.rows)) {
            if (row.kind !== 'cells') continue;
            const title = row.title ?? '';
            highest[title] = Math.max(highest[title] ?? 0, countLevels(row.marks));
        }
        return highest;
    }, [frames]);
    const stepper = useStepper(frames.length);
    const frame = frames[stepper.index];
    const line = code.lines[frame.line];

    return (
        <>
            <Scene rows={frame.rows} levels={levels} />
            <p className="visual-note" aria-live={stepper.playing ? 'off' : 'polite'}>
                {frame.note}
            </p>
            <StepControls stepper={stepper} />
            {frames.some(({values}) => values.length > 0) && (
                <div className="visual-values">
                    {frame.values.map(([name, value]) => (
                        <span key={name}>
                            {name} = <b>{value}</b>
                        </span>
                    ))}
                </div>
            )}
            {hasCode && (
                <div className="visual-code" style={{'--line': line} as React.CSSProperties}>
                    <span className="visual-code-line" aria-hidden="true" />
                    <SafeMarkdown>{'```csharp\n' + code.text + '\n```'}</SafeMarkdown>
                </div>
            )}
        </>
    );
}

/** An algorithm that the learner plays forward and back, with the lesson data or with their own. */
export function LessonSteps({algorithm, texts, hasCode}: StepsBlock) {
    const text = messages.lesson.visual;
    const titleId = useId();
    const [current, setCurrent] = useState(texts);
    const [run, setRun] = useState(0);
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(texts);
    const [problem, setProblem] = useState<string>();
    const editable = algorithm.fields.length > 0;

    const start = (next: InputTexts) => {
        const result = readInput(algorithm, next);
        if ('problem' in result) {
            setProblem(result.problem);
            return;
        }
        setProblem(undefined);
        setDraft(next);
        setCurrent(next);
        setRun(run + 1);
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        start(draft);
    };

    return (
        <section className="lesson-step visual" aria-labelledby={titleId}>
            <div className="visual-head">
                <p className="lesson-step-label" id={titleId}>
                    {text.label(algorithm.title)}
                </p>
                {editable && (
                    <Button aria-expanded={editing} onClick={() => setEditing(!editing)}>
                        {text.ownData}
                    </Button>
                )}
            </div>
            {editing && (
                <form className="visual-form" onSubmit={submit}>
                    {algorithm.fields.map(field => (
                        <label key={field.name}>
                            {field.label}
                            <TextInput
                                value={draft[field.name] ?? ''}
                                inputMode={field.kind === 'text' ? 'text' : 'numeric'}
                                spellCheck={false}
                                autoComplete="off"
                                onChange={event => setDraft({...draft, [field.name]: event.currentTarget.value})}
                            />
                        </label>
                    ))}
                    <div className="visual-form-actions">
                        <Button type="submit" variant="primary">
                            {text.show}
                        </Button>
                        {algorithm.fields.some(field => field.kind === 'numbers') && (
                            <Button onClick={() => start(shuffle(algorithm, current))}>{text.random}</Button>
                        )}
                        <Button onClick={() => start(texts)}>{text.reset}</Button>
                    </div>
                    <p className="visual-problem" role="alert">
                        {problem}
                    </p>
                </form>
            )}
            <Player key={run} algorithm={algorithm} texts={current} hasCode={hasCode} />
        </section>
    );
}
