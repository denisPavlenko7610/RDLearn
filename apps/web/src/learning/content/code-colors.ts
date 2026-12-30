import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cmake from 'highlight.js/lib/languages/cmake';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import css from 'highlight.js/lib/languages/css';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import http from 'highlight.js/lib/languages/http';
import ini from 'highlight.js/lib/languages/ini';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import lua from 'highlight.js/lib/languages/lua';
import markdown from 'highlight.js/lib/languages/markdown';
import powershell from 'highlight.js/lib/languages/powershell';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import yaml from 'highlight.js/lib/languages/yaml';
import {createLowlight} from 'lowlight';
import {gdscript} from './gdscript.ts';
import {htmlWithServer} from './html-with-server.ts';

interface HtmlNode {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: HtmlNode[];
}

/** Only the languages the lessons use: the full set is many times larger. A new one is added here. */
const highlighter = createLowlight({
    bash,
    c,
    cmake,
    cpp,
    csharp,
    css,
    dockerfile,
    gdscript,
    http,
    ini,
    javascript,
    json,
    lua,
    markdown,
    powershell,
    python,
    sql,
    typescript,
    xml: htmlWithServer,
    yaml,
});
highlighter.registerAlias({
    csharp: ['aspnet'],
    python: ['fastapi', 'pandas'],
    sql: ['postgres'],
    xml: ['vue'],
    typescript: ['react', 'angular', 'playwright'],
});

const getText = (node: HtmlNode): string => node.value ?? (node.children ?? []).map(getText).join('');

function colorCode(node: HtmlNode) {
    for (const child of node.children ?? []) {
        const classes = child.properties?.className;
        if (node.tagName !== 'pre' || child.tagName !== 'code' || !Array.isArray(classes)) {
            colorCode(child);
            continue;
        }
        const name = classes.map(String).find(item => item.startsWith('language-'));
        const language = name?.slice('language-'.length);
        // Text and the pictures and questions of a lesson are not code.
        if (!language || !highlighter.registered(language)) continue;
        classes.unshift('hljs');
        child.children = highlighter.highlight(language, getText(child)).children as HtmlNode[];
    }
}

/** Colors of the code blocks. */
export const rehypeCodeColors = () => colorCode;
