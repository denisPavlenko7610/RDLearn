import {closeBrackets, closeBracketsKeymap} from '@codemirror/autocomplete';
import {defaultKeymap, history, historyKeymap, indentWithTab} from '@codemirror/commands';
import {bracketMatching, indentOnInput, indentUnit} from '@codemirror/language';
import {highlightSelectionMatches, searchKeymap} from '@codemirror/search';
import {Annotation, Compartment, EditorState} from '@codemirror/state';
import {
    drawSelection,
    EditorView,
    highlightActiveLine,
    highlightActiveLineGutter,
    highlightSpecialChars,
    keymap,
    lineNumbers,
} from '@codemirror/view';
import {useEffect, useImperativeHandle, useRef, useState, type Ref} from 'react';
import {messages} from '../../locales/index.ts';
import type {EditorFontSize} from './editor-font-size';
import {loadLanguage} from './editor-languages';
import {isTooLong} from './editor-limits';
import {revealDiagnostic, type DiagnosticPosition} from './editor-navigation';
import {insertSnippet} from './editor-snippets';
import {createEditorSync} from './editor-sync';
import {editorThemes} from './editor-theme';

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

/** The text comes from the application and not from the learner. */
const external = Annotation.define<boolean>();

const tooLongFilter = EditorState.changeFilter.of(
    transaction =>
        transaction.annotation(external) === true ||
        !isTooLong(transaction.newDoc.length, transaction.startState.doc.length),
);

const describe = (language: string, disabled: boolean) => [
    EditorView.contentAttributes.of({
        'aria-label': [messages.editor.ariaLabel, messages.editor.languages[language]].filter(Boolean).join(' '),
        'aria-readonly': String(disabled),
    }),
    EditorState.readOnly.of(disabled),
];

const sizeOf = (fontSize: EditorFontSize) => EditorView.theme({'&': {fontSize: `${fontSize}px`}});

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
    const editorRef = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);
    const cursorPlacedRef = useRef(false);
    const optionsRef = useRef({value, language, disabled, theme, fontSize});
    const [sync] = useState(createEditorSync);
    const [parts] = useState(() => ({
        colors: new Compartment(),
        description: new Compartment(),
        theme: new Compartment(),
        fontSize: new Compartment(),
    }));

    useEffect(() => {
        onChangeRef.current = onChange;
        optionsRef.current = {value, language, disabled, theme, fontSize};
    }, [disabled, fontSize, language, onChange, theme, value]);

    useEffect(() => {
        if (!hostRef.current) return;
        const options = optionsRef.current;
        const editor = new EditorView({
            parent: hostRef.current,
            state: EditorState.create({
                doc: options.value,
                extensions: [
                    lineNumbers(),
                    highlightActiveLine(),
                    highlightActiveLineGutter(),
                    highlightSpecialChars(),
                    highlightSelectionMatches(),
                    history(),
                    drawSelection(),
                    // A name repeated in an inserted block is typed in all its places at once.
                    EditorState.allowMultipleSelections.of(true),
                    indentOnInput(),
                    indentUnit.of('    '),
                    EditorState.tabSize.of(4),
                    EditorState.phrases.of(messages.editor.phrases),
                    bracketMatching(),
                    closeBrackets(),
                    keymap.of([
                        ...closeBracketsKeymap,
                        ...defaultKeymap,
                        ...searchKeymap,
                        ...historyKeymap,
                        indentWithTab,
                    ]),
                    tooLongFilter,
                    parts.colors.of([]),
                    parts.description.of(describe(options.language, options.disabled)),
                    parts.theme.of(editorThemes[options.theme]),
                    parts.fontSize.of(sizeOf(options.fontSize)),
                    EditorView.updateListener.of(({docChanged, transactions, state}) => {
                        if (!docChanged || transactions.some(transaction => transaction.annotation(external))) return;
                        const text = state.doc.toString();
                        sync.typed(text);
                        onChangeRef.current(text);
                    }),
                    EditorView.domEventHandlers({
                        focus: () => {
                            cursorPlacedRef.current = true;
                        },
                    }),
                ],
            }),
        });
        editorRef.current = editor;
        cursorPlacedRef.current = false;
        // The e2e helpers write the code at once; playwright.static.config.ts sets the flag for its production build.
        if (import.meta.env.DEV || import.meta.env.VITE_E2E === 'true') {
            (window as unknown as {codeEditor?: EditorView}).codeEditor = editor;
        }

        return () => {
            editor.destroy();
            editorRef.current = null;
        };
    }, [parts, sync]);

    useEffect(() => {
        const editor = editorRef.current;
        if (!editor || !sync.isExternal(value) || editor.state.doc.eq(editor.state.toText(value))) return;
        editor.dispatch({
            changes: {from: 0, to: editor.state.doc.length, insert: value},
            annotations: external.of(true),
        });
    }, [sync, value]);

    useEffect(() => {
        let current = true;
        void loadLanguage(language).then(colors => {
            if (current) editorRef.current?.dispatch({effects: parts.colors.reconfigure(colors)});
        });
        return () => {
            current = false;
        };
    }, [language, parts]);

    useEffect(() => {
        editorRef.current?.dispatch({effects: parts.description.reconfigure(describe(language, disabled))});
    }, [disabled, language, parts]);

    useEffect(() => {
        editorRef.current?.dispatch({effects: parts.fontSize.reconfigure(sizeOf(fontSize))});
    }, [fontSize, parts]);

    useEffect(() => {
        editorRef.current?.dispatch({effects: parts.theme.reconfigure(editorThemes[theme])});
    }, [parts, theme]);

    useEffect(() => {
        if (diagnosticNavigation && editorRef.current) revealDiagnostic(editorRef.current, diagnosticNavigation);
    }, [diagnosticNavigation]);

    useImperativeHandle(
        ref,
        () => ({
            insertSnippet(code) {
                const editor = editorRef.current;
                if (!editor) return;
                // Before the first focus the learner has not chosen a place, so the block goes after the code.
                insertSnippet(editor, code, cursorPlacedRef.current ? undefined : editor.state.doc.length);
            },
        }),
        [],
    );

    return <div className="code-editor" ref={hostRef} />;
}

export default CodeEditor;
