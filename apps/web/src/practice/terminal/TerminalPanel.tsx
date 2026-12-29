import {useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode} from 'react';
import {Button, TextInput} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {MoreMenu} from '../components/MoreMenu';
import type {SaveStatus} from '../hooks/useDraft';
import {maxEditorLength, readEdit, writeEdit, type Edit} from './editor.ts';
import {resolvePath} from './computer.ts';
import {DockerView} from './docker/DockerView';
import {RepositoryView} from './RepositoryView';
import {isTable} from './table.ts';
import {maxCommandLength, maxTerminalCommands, replay, shortPath, type TerminalSetup} from './shell';
import './terminal.css';

const text = messages.practice.terminal;
const clearing = /^(?:clear|cls|clear-host)$/i;

export interface TerminalPanelProps {
    setup: TerminalSetup;
    /** Typed commands, one per line: the state of the pretend computer is rebuilt from them. */
    source: string;
    saveStatus: SaveStatus;
    disabled: boolean;
    onSourceChange: (source: string) => void;
    onCheck: () => void;
    menu?: ReactNode;
}

export function TerminalPanel({
    setup,
    source,
    saveStatus,
    disabled,
    onSourceChange,
    onCheck,
    menu,
}: TerminalPanelProps) {
    const {state, steps} = useMemo(() => replay(setup, source), [setup, source]);
    const [command, setCommand] = useState('');
    /** How far back the arrows went; 0 is the line being typed. */
    const [back, setBack] = useState(0);
    const [edit, setEdit] = useState<Edit>();
    const log = useRef<HTMLDivElement>(null);
    const full = steps.length >= maxTerminalCommands;
    const visible = steps.slice(steps.findLastIndex(step => clearing.test(step.command)) + 1);

    useEffect(() => {
        log.current?.scrollTo({top: log.current.scrollHeight});
    }, [steps]);

    const addLine = (line: string) => onSourceChange(source ? `${source}\n${line}` : line);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const line = command.trim();
        if (!line || disabled || full) return;
        setCommand('');
        setBack(0);
        const opened = readEdit(line);
        if (opened && opened.text === undefined) {
            setEdit({...opened, text: state.files.get(resolvePath(state, opened.path)) ?? ''});
        } else addLine(line);
    };

    const saveEdit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!edit) return;
        addLine(writeEdit(edit.command, edit.text ?? ''));
        setEdit(undefined);
    };

    const recall = (event: KeyboardEvent<HTMLInputElement>) => {
        const move = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
        if (!move) return;
        event.preventDefault();
        const next = Math.min(Math.max(back + move, 0), steps.length);
        if (next === back) return;
        setBack(next);
        setCommand(next === 0 ? '' : steps[steps.length - next].command);
    };

    const restart = () => {
        if (steps.length === 0 || window.confirm(text.restartConfirm)) onSourceChange('');
    };

    return (
        <div className="editor-panel panel terminal-panel">
            <div className="editor-header">
                <div className="editor-tabs">
                    <span className="file-icon" aria-hidden="true">
                        &gt;_
                    </span>
                    <strong>{text.title}</strong>
                </div>
                <span className="editor-status">bash · PowerShell</span>
            </div>
            <p className="terminal-note">{text.note}</p>
            <div className="terminal-log" ref={log} role="log" aria-label={text.log} tabIndex={0}>
                {steps.length === 0 && <p>{text.empty}</p>}
                {visible.map((step, index) => (
                    <div key={steps.length - visible.length + index}>
                        <pre className="terminal-command">
                            <span className="terminal-prompt">{shortPath(setup, step.cwd)} $</span> {step.command}
                        </pre>
                        {step.stdout && <pre data-table={isTable(step.stdout) || undefined}>{step.stdout}</pre>}
                        {step.stderr && <pre className="terminal-error">{step.stderr}</pre>}
                        {step.problem && <p>{text.problems[step.problem]}</p>}
                    </div>
                ))}
            </div>
            {edit ? (
                <form className="terminal-editor" onSubmit={saveEdit}>
                    <strong>{text.editor.title(edit.path)}</strong>
                    <textarea
                        aria-label={text.editor.text}
                        value={edit.text}
                        maxLength={maxEditorLength}
                        rows={Math.min(Math.max((edit.text ?? '').split('\n').length + 1, 6), 16)}
                        autoFocus
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        onChange={event => setEdit({...edit, text: event.currentTarget.value})}
                    />
                    <div className="terminal-editor-actions">
                        <Button type="submit" variant="primary">
                            {text.editor.save}
                        </Button>
                        <Button onClick={() => setEdit(undefined)}>{text.editor.cancel}</Button>
                    </div>
                </form>
            ) : (
                <form className="terminal-form" onSubmit={submit}>
                    <label className="terminal-prompt" htmlFor="terminal-command">
                        <span className="terminal-label">{text.input}</span>
                        {shortPath(setup, state.cwd)} $
                    </label>
                    <TextInput
                        id="terminal-command"
                        value={command}
                        maxLength={maxCommandLength}
                        disabled={disabled || full}
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        onKeyDown={recall}
                        onChange={event => {
                            setCommand(event.currentTarget.value);
                            setBack(0);
                        }}
                    />
                    <Button type="submit" disabled={disabled || full || !command.trim()}>
                        {text.send}
                    </Button>
                </form>
            )}
            <RepositoryView state={state} />
            <DockerView state={state} />
            {full && (
                <p className="terminal-note" role="status">
                    {text.limit}
                </p>
            )}
            <div className="editor-footer">
                <span>
                    {saveStatus === 'pending' || saveStatus === 'saving'
                        ? messages.practice.saving
                        : saveStatus === 'saved'
                          ? messages.practice.savedLocally
                          : saveStatus === 'quota-exceeded'
                            ? messages.storage.quotaExceeded
                            : saveStatus === 'error'
                              ? messages.practice.saveError
                              : text.autosave}
                </span>
            </div>
            <div className="action-row">
                <Button variant="primary" onClick={onCheck} disabled={disabled}>
                    <span>✓</span> {messages.practice.check}
                </Button>
                <MoreMenu>
                    <Button onClick={restart} disabled={disabled}>
                        {text.restart}
                    </Button>
                    {menu}
                </MoreMenu>
            </div>
        </div>
    );
}
