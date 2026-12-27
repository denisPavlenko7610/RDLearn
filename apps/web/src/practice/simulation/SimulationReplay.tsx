import {useEffect, useMemo, useState} from 'react';
import {isMotionAllowed, useIdleMotion} from '../../appearance/use-motion';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {commandLines, simulate} from './simulate';

const {simulation} = messages.practice;

export function SimulationReplay({grid, stdout, resultId}: {grid: readonly string[]; stdout: string; resultId: string}) {
    const {frames, total, takenAt, error, completed} = useMemo(
        () => simulate(grid, commandLines(stdout)),
        [grid, stdout],
    );
    const finalStep = frames.length - 1 + Number(Boolean(error));
    const initialStep = isMotionAllowed() ? 0 : finalStep;
    const [playback, setPlayback] = useState({resultId, step: initialStep, playing: true});
    if (playback.resultId !== resultId) {
        setPlayback({resultId, step: initialStep, playing: true});
    }
    const {step, playing} = playback;
    const idleMotion = useIdleMotion();
    const displayedStep = playing && !isMotionAllowed() ? finalStep : step;

    useEffect(() => {
        if (!playing || !idleMotion || step >= finalStep) return;
        const timer = window.setTimeout(() => setPlayback({...playback, step: step + 1}), 300);
        return () => window.clearTimeout(timer);
    }, [playback, playing, idleMotion, step, finalStep]);

    const frame = frames[Math.min(displayedStep, frames.length - 1)];
    const map = grid.map((line, row) =>
        Array.from(line, (cell, column) => {
            if (row === frame.row && column === frame.column) return 'R';
            if (cell === 'R' || (takenAt.get(`${row}:${column}`) ?? Infinity) <= displayedStep) return '.';
            return cell;
        }).join(' '),
    ).join('\n');

    return (
        <section aria-label={simulation.title}>
            <h3 className="case-kind">{simulation.title}</h3>
            <pre className="stdout simulation-map" aria-hidden="true">{map}</pre>
            <p>
                {simulation.position(frame.row + 1, frame.column + 1, frame.collected, total)}
            </p>
            {displayedStep === finalStep && (
                <p>
                    {error
                        ? simulation.commandError(error.line, simulation.errors[error.kind])
                        : completed ? simulation.completed : simulation.incomplete}
                </p>
            )}
            <div className="task-help-actions">
                <Button disabled={displayedStep >= finalStep} onClick={() => {
                    setPlayback({resultId, step: displayedStep + 1, playing: false});
                }}>{simulation.step}</Button>
                <Button onClick={() => {
                    setPlayback({resultId, step: 0, playing: false});
                }}>{simulation.restart}</Button>
            </div>
        </section>
    );
}