import {HighlightStyle, syntaxHighlighting} from '@codemirror/language';
import type {Extension} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {tags} from '@lezer/highlight';

interface Palette {
    background: string;
    text: string;
    lineNumber: string;
    cursor: string;
    selection: string;
    activeLine: string;
    bracket: string;
    keyword: string;
    control: string;
    type: string;
    function: string;
    variable: string;
    string: string;
    number: string;
    comment: string;
    error: string;
}

const dark: Palette = {
    background: '#111925',
    text: '#c9d6e8',
    lineNumber: '#8291a9',
    cursor: '#54c7df',
    selection: '#264f78',
    activeLine: '#ffffff0a',
    bracket: '#3b5168',
    keyword: '#569cd6',
    control: '#c586c0',
    type: '#4ec9b0',
    function: '#dcdcaa',
    variable: '#9cdcfe',
    string: '#ce9178',
    number: '#b5cea8',
    comment: '#7fae6b',
    error: '#f48771',
};

const light: Palette = {
    background: '#ffffff',
    text: '#1e293b',
    lineNumber: '#64748b',
    cursor: '#0e7490',
    selection: '#bfdbfe',
    activeLine: '#0f172a0a',
    bracket: '#cbd5e1',
    keyword: '#0000ff',
    control: '#af00db',
    type: '#1f6f86',
    function: '#795e26',
    variable: '#001080',
    string: '#a31515',
    number: '#096d48',
    comment: '#0a7000',
    error: '#b91c1c',
};

function createTheme(colors: Palette, isDark: boolean): Extension {
    return [
        EditorView.theme(
            {
                '&': {height: '100%', color: colors.text, backgroundColor: colors.background},
                '&.cm-focused': {outline: 'none'},
                '.cm-scroller': {
                    fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, Menlo, monospace",
                    lineHeight: '25px',
                },
                '.cm-content': {padding: '14px 0', caretColor: colors.cursor},
                '.cm-gutters': {backgroundColor: colors.background, color: colors.lineNumber, border: 'none'},
                '.cm-lineNumbers .cm-gutterElement': {minWidth: '44px', padding: '0 12px 0 8px'},
                '.cm-activeLine, .cm-activeLineGutter': {backgroundColor: colors.activeLine},
                '.cm-cursor': {borderLeftColor: colors.cursor, borderLeftWidth: '2px'},
                '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': {
                    backgroundColor: colors.selection,
                },
                '&.cm-focused .cm-matchingBracket': {backgroundColor: colors.bracket},
                '.cm-snippetField': {backgroundColor: colors.bracket},
                '.cm-panels': {color: colors.text, backgroundColor: colors.background},
            },
            {dark: isDark},
        ),
        syntaxHighlighting(
            HighlightStyle.define([
                {tag: [tags.keyword, tags.bool, tags.null, tags.self, tags.modifier, tags.meta], color: colors.keyword},
                {tag: [tags.controlKeyword, tags.moduleKeyword], color: colors.control},
                {tag: [tags.typeName, tags.className, tags.namespace, tags.tagName], color: colors.type},
                {
                    tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.labelName],
                    color: colors.function,
                },
                {tag: [tags.variableName, tags.propertyName, tags.attributeName], color: colors.variable},
                {tag: [tags.string, tags.special(tags.string), tags.regexp, tags.character], color: colors.string},
                {tag: [tags.number, tags.escape, tags.atom], color: colors.number},
                {tag: tags.comment, color: colors.comment},
                {tag: tags.invalid, color: colors.error},
            ]),
        ),
    ];
}

export const editorThemes = {dark: createTheme(dark, true), light: createTheme(light, false)};
