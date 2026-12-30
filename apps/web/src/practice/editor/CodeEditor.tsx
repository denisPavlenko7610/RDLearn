import {useEffect, useImperativeHandle, useRef, useState, type Ref} from 'react';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/features/snippet/register.js';
import 'monaco-editor/languages/definitions/cpp/register.js';
import 'monaco-editor/languages/definitions/csharp/register.js';
import 'monaco-editor/languages/definitions/python/register.js';
import 'monaco-editor/languages/definitions/javascript/register.js';
import 'monaco-editor/languages/definitions/sql/register.js';
import 'monaco-editor/languages/definitions/pgsql/register.js';
import 'monaco-editor/languages/definitions/lua/register.js';
import 'monaco-editor/languages/definitions/html/register.js';
import 'monaco-editor/languages/definitions/typescript/register.js';
import 'monaco-editor/min/vs/editor/editor.main.css';
import type {EditorFontSize} from './editor-font-size';
import {shouldRejectEditorValue} from './editor-limits';
import {createEditorSync} from './editor-sync';
import {insertSnippet} from './editor-snippets';
import {revealDiagnostic, type DiagnosticPosition} from './editor-navigation';
import {messages} from '../../locales/index.ts';

// Expose Monaco to E2E helpers; playwright.static.config.ts sets the flag for its production build.
if (import.meta.env.DEV || import.meta.env.VITE_E2E === 'true') {
  (window as unknown as { monaco: typeof monaco }).monaco = monaco;
}

export type CodeEditorHandle = {
    insertSnippet: (code: string) => void;
};

type CodeEditorProps = {
    ref?: Ref<CodeEditorHandle>;
    value: string;
    language: string;
    disabled: boolean;
    theme: 'dark' | 'light';
    fontSize: EditorFontSize;
    diagnosticNavigation: DiagnosticPosition | null;
    onChange: (value: string) => void;
};

globalThis.MonacoEnvironment = {
    getWorker: () => new EditorWorker(),
};

monaco.editor.defineTheme('rdlearn-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
        'editor.background': '#111925',
        'editor.foreground': '#c9d6e8',
        'editorLineNumber.foreground': '#556177',
        'editorCursor.foreground': '#54c7df',
        'editor.selectionBackground': '#264f78',
    },
});

monaco.editor.defineTheme('rdlearn-light', {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#1e293b',
        'editorLineNumber.foreground': '#64748b',
        'editorCursor.foreground': '#0e7490',
        'editor.selectionBackground': '#bfdbfe',
    },
});

const editorLabel = (language: string) =>
    [messages.editor.ariaLabel, messages.editor.languages[language]].filter(Boolean).join(' ');

function CodeEditor({
    ref,
    value,
    language,
    disabled,
    theme,
    fontSize,
    diagnosticNavigation,
    onChange,
}: CodeEditorProps) {
    const hostRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
    const acceptedValueRef = useRef(value);
    const onChangeRef = useRef(onChange);
    const editorOptionsRef = useRef({value, language, disabled, theme, fontSize});
    const suppressChangeRef = useRef(false);
    const cursorPlacedRef = useRef(false);
    const [sync] = useState(createEditorSync);

    useEffect(() => {
        onChangeRef.current = onChange;
        editorOptionsRef.current = {value, language, disabled, theme, fontSize};
    }, [disabled, fontSize, language, onChange, theme, value]);

    useEffect(() => {
        if (!hostRef.current) return;

        const options = editorOptionsRef.current;
        const editor = monaco.editor.create(hostRef.current, {
            value: options.value,
            language: options.language,
            theme: options.theme === 'light' ? 'rdlearn-light' : 'rdlearn-dark',
            ariaLabel: editorLabel(options.language),
            automaticLayout: true,
            minimap: {enabled: false},
            lineNumbers: 'on',
            readOnly: options.disabled,
            fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, Menlo, monospace",
            fontSize: options.fontSize,
            lineHeight: 25,
            tabSize: 4,
            insertSpaces: true,
            scrollBeyondLastLine: false,
            wordWrap: 'off',
            padding: {top: 14, bottom: 14},
        });
        editorRef.current = editor;
        cursorPlacedRef.current = false;
        const focusListener = editor.onDidFocusEditorText(() => {
            cursorPlacedRef.current = true;
        });

        const changeListener = editor.onDidChangeModelContent(() => {
            if (suppressChangeRef.current) return;

            const nextValue = editor.getValue();
            if (shouldRejectEditorValue(nextValue, acceptedValueRef.current)) {
                const model = editor.getModel();
                const selection = editor.getSelection();
                const selectionOffsets =
                    model && selection
                        ? [
                              model.getOffsetAt(selection.getStartPosition()),
                              model.getOffsetAt(selection.getEndPosition()),
                          ]
                        : undefined;
                const acceptedValue = acceptedValueRef.current;
                suppressChangeRef.current = true;
                editor.setValue(acceptedValue);
                const restoredModel = editor.getModel();
                if (restoredModel && selectionOffsets) {
                    const start = restoredModel.getPositionAt(Math.min(selectionOffsets[0], acceptedValue.length));
                    const end = restoredModel.getPositionAt(Math.min(selectionOffsets[1], acceptedValue.length));
                    editor.setSelection(
                        new monaco.Selection(start.lineNumber, start.column, end.lineNumber, end.column),
                    );
                }
                suppressChangeRef.current = false;
                return;
            }

            acceptedValueRef.current = nextValue;
            sync.typed(nextValue);
            onChangeRef.current(nextValue);
        });

        return () => {
            changeListener.dispose();
            focusListener.dispose();
            editor.dispose();
            editorRef.current = null;
        };
    }, [sync]);

    useEffect(() => {
        const editor = editorRef.current;
        if (!editor || !sync.isExternal(value) || editor.getValue() === value) return;

        acceptedValueRef.current = value;
        suppressChangeRef.current = true;
        editor.setValue(value);
        suppressChangeRef.current = false;
    }, [sync, value]);

    useEffect(() => {
        editorRef.current?.updateOptions({readOnly: disabled});
    }, [disabled]);

    useEffect(() => {
        editorRef.current?.updateOptions({fontSize});
    }, [fontSize]);

    useEffect(() => {
        monaco.editor.setTheme(theme === 'light' ? 'rdlearn-light' : 'rdlearn-dark');
    }, [theme]);

    useEffect(() => {
        const editor = editorRef.current;
        if (diagnosticNavigation && editor) revealDiagnostic(editor, diagnosticNavigation);
    }, [diagnosticNavigation]);

    useImperativeHandle(
        ref,
        () => ({
            insertSnippet(code) {
                const editor = editorRef.current;
                if (!editor) return;
                // Before the first focus the learner has not chosen a place, so the block goes after the code.
                const end = editor.getModel()?.getFullModelRange().getEndPosition();
                insertSnippet(editor, code, cursorPlacedRef.current ? undefined : end);
            },
        }),
        [],
    );

    return <div className="code-editor" ref={hostRef} />;
}

export default CodeEditor;
