import {lazy, Suspense, useRef} from 'react';
import type {CodeEditorHandle} from '../../components/CodeEditor';
import {Button} from '../../components/ui';
import {messages, currentLocale} from '../../locales/index.ts';
import {readEditorFontSize} from '../../learning/editor-font-size';
import {maxEditorSourceLength} from '../../learning/editor-limits';
import {maxStdinLength} from '../../learning/runner-input';
import type {DiagnosticPosition} from '../../learning/editor-navigation';
import type {CodeSnippet} from '../../learning/preview-content';
import type {SaveStatus} from '../hooks/useDraft';
import {confirmSourceReset} from '../../learning/source-reset';
import {SnippetBar} from './SnippetBar';

const CodeEditor = lazy(() => import('../../components/CodeEditor'));

export interface EditorPanelProps {
    source: string;
    stdin: string;
    theme: 'dark' | 'light';
    saveStatus: SaveStatus;
    snippets: readonly CodeSnippet[];
    draftLoaded: boolean;
    busy: boolean;
    /** False only when nothing can run the code; the runner may still be loading. */
    runnerAvailable: boolean;
    /** The learner started working in the editor. */
    onEngage: () => void;
    diagnosticNavigation: DiagnosticPosition | null;
    onSourceChange: (source: string) => void;
    onStdinChange: (stdin: string) => void;
    onRun: () => void;
    onCheck?: () => void;
    onStop: () => void;
    onReset: () => void;
    initialCode: string;
}

export function EditorPanel({
    source,
    stdin,
    theme,
    saveStatus,
    snippets,
    draftLoaded,
    busy,
    runnerAvailable,
    onEngage,
    diagnosticNavigation,
    onSourceChange,
    onStdinChange,
    onRun,
    onCheck,
    onStop,
    onReset,
    initialCode,
}: EditorPanelProps) {
    const editorFontSize = readEditorFontSize();
    const editorRef = useRef<CodeEditorHandle>(null);

    const handleReset = () => {
        if (confirmSourceReset(source, initialCode, message => window.confirm(message))) {
            onReset();
        }
    };

    return (
        <div className="editor-panel panel" onFocus={onEngage}>
            <div className="editor-header">
                <div className="editor-tabs">
                    <span className="file-icon">C#</span>
                    <strong>Solution.cs</strong>
                    <span className={`unsaved-dot ${saveStatus === 'saved' ? 'saved' : ''}`} />
                </div>
                <span className="editor-status">C# · .NET 10</span>
            </div>
            <Suspense
                fallback={
                    <div className="editor-wrap">
                        <div className="editor-loading" role="status">
                            {messages.practice.loadingEditor}
                        </div>
                    </div>
                }
            >
                <SnippetBar
                    snippets={snippets}
                    disabled={!draftLoaded || busy}
                    onInsert={code => editorRef.current?.insertSnippet(code)}
                />
                <div className="editor-wrap">
                    <CodeEditor
                        ref={editorRef}
                        value={source}
                        theme={theme}
                        fontSize={editorFontSize}
                        disabled={!draftLoaded || busy}
                        diagnosticNavigation={diagnosticNavigation}
                        onChange={onSourceChange}
                    />
                </div>
            </Suspense>
            {/* Exercises have fixed data, so the input stays folded unless the learner needs it. */}
            <details className="stdin-panel" open={!onCheck}>
                <summary>{messages.practice.standardInput}</summary>
                <div className="stdin-panel-header">
                    <label htmlFor="runner-stdin">{messages.practice.stdinLabel}</label>
                    <span>
                        {stdin.length.toLocaleString(currentLocale)} / {maxStdinLength.toLocaleString(currentLocale)}
                    </span>
                </div>
                <textarea
                    id="runner-stdin"
                    rows={2}
                    value={stdin}
                    maxLength={maxStdinLength}
                    disabled={!draftLoaded || busy}
                    placeholder={messages.practice.stdinPlaceholder}
                    onChange={event => onStdinChange(event.currentTarget.value)}
                />
            </details>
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
                              : draftLoaded
                                ? messages.practice.draftReady
                                : messages.practice.loadingDraft}
                </span>
                <span>
                    {source.length.toLocaleString(currentLocale)} /{' '}
                    {maxEditorSourceLength.toLocaleString(currentLocale)}
                </span>
            </div>
            <div className="action-row">
                <Button onClick={handleReset} disabled={busy || !draftLoaded}>
                    {messages.practice.reset}
                </Button>
                <div className="action-spacer" />
                {busy ? (
                    <Button variant="stop" onClick={onStop}>
                        <span>■</span> {messages.practice.stop}
                    </Button>
                ) : (
                    <>
                        <Button
                            variant={onCheck ? undefined : 'primary'}
                            onClick={onRun}
                            disabled={!runnerAvailable || !draftLoaded}
                        >
                            <span>▶</span> {messages.practice.run}
                        </Button>
                        {onCheck && (
                            <Button variant="primary" onClick={onCheck} disabled={!runnerAvailable || !draftLoaded}>
                                <span>✓</span> {messages.practice.check}
                            </Button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
