import {runnerLanguages, type LanguageInfo, type RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import {isLivePageKind, type LivePageKind} from '../../../../../packages/live-page/kinds.ts';
import {lazy, Suspense, useRef, type ReactNode} from 'react';
import type {CodeEditorHandle} from '../editor/CodeEditor';
import {Button} from '../../components/ui';
import {messages, currentLocale} from '../../locales/index.ts';
import {readEditorFontSize} from '../editor/editor-font-size';
import {maxEditorSourceLength} from '../editor/editor-limits';
import {maxStdinLength} from '../editor/runner-input';
import type {DiagnosticPosition} from '../editor/editor-navigation';
import type {CodeSnippet} from '../../learning/content/preview-content';
import type {SaveStatus} from '../hooks/useDraft';
import {confirmSourceReset} from '../editor/source-reset';
import {MoreMenu} from './MoreMenu';
import {SnippetBar} from './SnippetBar';

type EditorLanguage = RunnerLanguage | LivePageKind;

type EditorLook = Omit<LanguageInfo, 'runtime' | 'highlighting'> & {highlighting?: string};

const editorLanguages: Readonly<Record<EditorLanguage, EditorLook>> = {
    ...runnerLanguages,
    html: {name: 'HTML', icon: '<>', fileName: 'index.html', version: 'HTML · CSS'},
    react: {name: 'React', icon: '⚛', fileName: 'App.tsx', version: 'React 19', highlighting: 'typescript'},
    angular: {name: 'Angular', icon: 'A', fileName: 'app.ts', version: 'Angular 22', highlighting: 'typescript'},
    playwright: {
        name: 'Playwright',
        icon: 'PW',
        fileName: 'shop.spec.ts',
        version: 'Playwright 1.6',
        highlighting: 'typescript',
    },
    vue: {name: 'Vue', icon: 'V', fileName: 'App.vue', version: 'Vue 3.5', highlighting: 'html'},
};

const CodeEditor = lazy(() => import('../editor/CodeEditor'));

export interface EditorPanelProps {
    source: string;
    stdin: string;
    theme: 'dark' | 'light';
    saveStatus: SaveStatus;
    /** Picks the highlighting and the file name. */
    language?: EditorLanguage;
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
    checkDisabled?: boolean;
    onStop: () => void;
    onReset: () => void;
    initialCode: string;
    /** What the code draws, shown right under it. */
    preview?: ReactNode;
    /** Rare actions shown in the menu under the reset. */
    menu?: ReactNode;
}

export function EditorPanel({
                                source,
                                stdin,
                                theme,
                                saveStatus,
                                language = 'csharp',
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
                                checkDisabled = false,
                                onStop,
                                onReset,
                                initialCode,
                                preview,
                                menu,
                            }: EditorPanelProps) {
    const editorFontSize = readEditorFontSize();
    const editorRef = useRef<CodeEditorHandle>(null);

    const editor = editorLanguages[language];

    const handleReset = () => {
        if (confirmSourceReset(source, initialCode, message => window.confirm(message))) {
            onReset();
        }
    };

    return (
        <div className="editor-panel panel" onFocus={onEngage}>
            <div className="editor-header">
                <div className="editor-tabs">
                    <span className="file-icon">{editor.icon}</span>
                    <strong>{editor.fileName}</strong>
                    <span className={`unsaved-dot ${saveStatus === 'saved' ? 'saved' : ''}`}/>
                </div>
                <span className="editor-status">{editor.version}</span>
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
                        language={editor.highlighting ?? language}
                        value={source}
                        theme={theme}
                        fontSize={editorFontSize}
                        disabled={!draftLoaded || busy}
                        diagnosticNavigation={diagnosticNavigation}
                        onChange={onSourceChange}
                    />
                </div>
            </Suspense>
            {/* Exercises bring their own data, so only the playground takes input. */}
            {preview}
            {!onCheck && !isLivePageKind(language) && editor.readsInputWith && (
                <details className="stdin-panel" open>
                    <summary>{messages.practice.standardInput}</summary>
                    <div className="stdin-panel-header">
                        <label htmlFor="runner-stdin">
                            {messages.practice.stdinLabel(language)}
                        </label>
                        <span>
                            {stdin.length.toLocaleString(currentLocale)} /{' '}
                            {maxStdinLength.toLocaleString(currentLocale)}
                        </span>
                    </div>
                    <textarea
                        id="runner-stdin"
                        rows={2}
                        value={stdin}
                        maxLength={maxStdinLength}
                        disabled={!draftLoaded || busy}
                        placeholder={messages.practice.stdinPlaceholder(language)}
                        onChange={event => onStdinChange(event.currentTarget.value)}
                    />
                </details>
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
                {/* The check also shows what the program printed, so an exercise needs no separate run. */}
                {busy ? (
                    <Button key="stop" variant="stop" onClick={onStop}>
                        <span>■</span> {messages.practice.stop}
                    </Button>
                ) : (
                    <Button
                        key="main"
                        variant="primary"
                        onClick={onCheck ?? onRun}
                        disabled={!runnerAvailable || !draftLoaded || (onCheck !== undefined && checkDisabled)}
                    >
                        <span>{onCheck ? '✓' : '▶'}</span> {onCheck ? messages.practice.check : messages.practice.run}
                    </Button>
                )}
                <MoreMenu>
                    <Button onClick={handleReset} disabled={busy || !draftLoaded}>
                        {messages.practice.reset}
                    </Button>
                    {menu}
                </MoreMenu>
            </div>
        </div>
    );
}