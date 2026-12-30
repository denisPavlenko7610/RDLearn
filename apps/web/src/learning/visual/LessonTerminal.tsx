import {useEffect, useMemo, useRef} from 'react';
import {messages} from '../../locales/index.ts';
import {DockerView} from '../../practice/terminal/docker/DockerView';
import {RepositoryView} from '../../practice/terminal/RepositoryView';
import {findRepository} from '../../practice/terminal/git/repository.ts';
import {InlineText} from '../lessons/LessonStepFrame';
import {StepControls} from './StepControls';
import {NetworkView} from './NetworkView';
import {SystemView} from './SystemView';
import {listFiles, listHosts, parseTerminal, type TerminalPicture} from './terminal.ts';
import {useStepper} from './useStepper.ts';
import {isTable} from '../../practice/terminal/table.ts';
import './terminal.css';

/** Commands one after another: the answer of the terminal and what became of the files or the history. */
function TerminalSteps({picture}: {picture: TerminalPicture}) {
    const text = messages.lesson.visual;
    const {mode, moments, stateAfter} = picture;
    const stepper = useStepper(moments.length + 1);
    const log = useRef<HTMLDivElement>(null);
    const {index} = stepper;
    const [state, before] = useMemo(
        () => [stateAfter(index), index ? stateAfter(index - 1) : undefined],
        [stateAfter, index],
    );
    const start = useMemo(() => stateAfter(0), [stateAfter]);
    const next = moments[index];

    useEffect(() => {
        // A long answer is read from its command, not from its end.
        const box = log.current;
        const last = box?.querySelector<HTMLElement>('[data-last]');
        if (box && last) box.scrollTo({top: last.offsetTop - box.offsetTop - 8});
    }, [index]);

    return (
        <section className="lesson-step visual terminal-visual" aria-label={text.terminal}>
            <p className="lesson-step-label">{text.terminal}</p>
            <div className="terminal-visual-log" ref={log} tabIndex={0} role="group" aria-label={text.terminalLog}>
                {moments.slice(0, index).map((moment, place) => (
                    <div key={place} data-last={place === index - 1 || undefined}>
                        <pre>
                            <span>{moment.place} $</span> <b>{moment.command}</b>
                        </pre>
                        {moment.output && (
                            <pre
                                data-failed={moment.failed || undefined}
                                data-table={isTable(moment.output) || undefined}
                            >
                                {moment.output}
                            </pre>
                        )}
                    </div>
                ))}
                {next && (
                    <pre className="terminal-visual-next">
                        <span>{next.place} $</span> {next.command}
                    </pre>
                )}
            </div>
            <p className="visual-note" aria-live={stepper.playing ? 'off' : 'polite'}>
                <InlineText>{index ? moments[index - 1].note : text.terminalStart}</InlineText>
            </p>
            <StepControls stepper={stepper} />
            {mode === 'net' ? (
                <NetworkView
                    hosts={listHosts(state, before, index ? moments[index - 1].command : '')}
                    failed={index > 0 && moments[index - 1].failed}
                />
            ) : mode === 'docker' ? (
                <DockerView state={state} before={before} />
            ) : mode === 'system' ? (
                <SystemView state={state} before={before} start={start} />
            ) : mode === 'files' || !findRepository(state) ? (
                <ul className="terminal-visual-files" aria-label={text.files}>
                    {listFiles(state, before).map(row => (
                        <li
                            key={row.path}
                            style={{'--depth': row.depth} as React.CSSProperties}
                            data-change={row.change}
                            aria-current={row.isHere ? 'location' : undefined}
                        >
                            <span aria-hidden="true">{row.isFolder ? '📁' : '📄'}</span> {row.name}
                            {row.isHere && <small>{text.here}</small>}
                        </li>
                    ))}
                </ul>
            ) : (
                <RepositoryView state={state} />
            )}
        </section>
    );
}

export default function LessonTerminal({name, source}: {name: string; source: string}) {
    const picture = useMemo(() => parseTerminal(name, source), [name, source]);
    return picture && <TerminalSteps picture={picture} />;
}
