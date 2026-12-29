import {messages} from '../../locales/index.ts';
import type {ShellState} from '../../practice/terminal/computer.ts';

interface SystemViewProps {
    state: ShellState;
    before?: ShellState;
    /** The start of the lesson: memory is drawn against it, so a stopped process does not stretch the others. */
    start: ShellState;
}

/** What works on the computer: processes with their memory, and services with their state. */
export function SystemView({state, before, start}: SystemViewProps) {
    const text = messages.lesson.visual;
    const {processes, services} = state;
    const most = Math.max(...[...processes, ...start.processes].map(item => item.memoryMb), 1);
    const gone = (before?.processes ?? []).filter(item => processes.every(({pid}) => pid !== item.pid));
    const isNew = (pid: number) => before?.processes.every(item => item.pid !== pid);
    return (
        <div className="system-view">
            {(processes.length > 0 || gone.length > 0) && (
                <ul aria-label={text.processes}>
                    {[...processes, ...gone].map(({pid, name, memoryMb, port, owner}) => (
                        <li
                            key={pid}
                            data-change={gone.some(item => item.pid === pid) ? 'gone' : isNew(pid) ? 'new' : undefined}
                        >
                            <code>{pid}</code>
                            <b>{name}</b>
                            <span>{[port && `:${port}`, owner].filter(Boolean).join(' · ')}</span>
                            <meter min={0} max={most} value={memoryMb} aria-label={text.memory} />
                            <span>{text.megabytes(memoryMb)}</span>
                        </li>
                    ))}
                </ul>
            )}
            {services.length > 0 && (
                <ul aria-label={text.services}>
                    {services.map(({name, status, enabled}) => (
                        <li key={name} data-status={status}>
                            <span aria-hidden="true">●</span>
                            <b>{name}</b>
                            <span>{text.serviceStatus[status]}</span>
                            <span>{enabled ? text.startsItself : text.startsByHand}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
