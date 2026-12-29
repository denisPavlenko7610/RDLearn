/** The part of YAML that compose files and manifests use: maps, lists, quotes, comments and `|` texts. */
export type YamlValue = string | number | boolean | null | YamlValue[] | YamlMap;
export interface YamlMap {
    [key: string]: YamlValue;
}

export class YamlError extends Error {}

interface Line {
    number: number;
    indent: number;
    text: string;
}

export const isMap = (value: YamlValue | undefined): value is YamlMap =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const keyPattern = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^\s#:"'[\]{},-][^:#]*?|-[^\s:]+):(?=\s|$)\s*/;

/** Cuts a comment that is not inside quotes. */
function cutComment(text: string): string {
    let quote = '';
    for (let index = 0; index < text.length; index++) {
        const char = text[index];
        if (quote) quote = char === quote ? '' : quote;
        else if (char === '"' || char === "'") quote = char;
        else if (char === '#' && (index === 0 || /\s/.test(text[index - 1]))) return text.slice(0, index).trimEnd();
    }
    return text.trimEnd();
}

function readScalar(text: string, line: number): YamlValue {
    const quoted = /^(["'])([\s\S]*)\1$/.exec(text);
    if (quoted) return quoted[1] === '"' ? quoted[2].replaceAll('\\n', '\n').replaceAll('\\"', '"') : quoted[2];
    if (/^["']/.test(text)) throw new YamlError(`yaml: line ${line}: found unexpected end of a quoted value`);
    if (/^[[{]/.test(text)) return readFlow(text, line);
    if (text === '' || text === '~' || text === 'null') return null;
    if (text === 'true' || text === 'false') return text === 'true';
    if (/^-?\d+(?:\.\d+)?$/.test(text)) return Number(text);
    return text;
}

/** `[a, b]` and `{key: value}` on one line. */
function readFlow(text: string, line: number): YamlValue {
    const isList = text.startsWith('[');
    if (!text.endsWith(isList ? ']' : '}')) throw new YamlError(`yaml: line ${line}: did not find expected ',' or end`);
    const parts: string[] = [];
    let depth = 0;
    let quote = '';
    let part = '';
    for (const char of text.slice(1, -1)) {
        if (quote) quote = char === quote ? '' : quote;
        else if (char === '"' || char === "'") quote = char;
        else if ('[{'.includes(char)) depth++;
        else if (']}'.includes(char)) depth--;
        if (char === ',' && !depth && !quote) {
            parts.push(part.trim());
            part = '';
        } else part += char;
    }
    if (part.trim()) parts.push(part.trim());
    if (isList) return parts.map(item => readScalar(item, line));
    return Object.fromEntries(
        parts.map(item => {
            const key = keyPattern.exec(item);
            if (!key) throw new YamlError(`yaml: line ${line}: did not find expected key`);
            return [unquote(key[1]), readScalar(item.slice(key[0].length), line)];
        }),
    );
}

const unquote = (key: string) => key.replace(/^(["'])(.*)\1$/, '$2').trim();

class Reader {
    private index = 0;
    private readonly lines: Line[];
    private readonly source: string[];

    constructor(text: string) {
        this.source = text.replaceAll('\r\n', '\n').split('\n');
        this.lines = this.source.flatMap((line, index) => {
            const number = index + 1;
            const body = cutComment(line);
            if (!body.trim()) return [];
            const indent = body.length - body.trimStart().length;
            if (body.slice(0, indent).includes('\t')) {
                throw new YamlError(`yaml: line ${number}: found character that cannot start any token (a tab)`);
            }
            return [{number, indent, text: body.trim()}];
        });
    }

    read(): YamlValue {
        if (!this.lines.length) return null;
        const value = this.readBlock(this.lines[0].indent);
        const rest = this.lines[this.index];
        if (rest) throw new YamlError(`yaml: line ${rest.number}: did not find expected key`);
        return value;
    }

    private readBlock(indent: number): YamlValue {
        const line = this.lines[this.index];
        if (/^-(?:\s|$)/.test(line.text)) return this.readList(indent);
        if (keyPattern.test(line.text)) return this.readMap(indent);
        this.index++;
        return readScalar(line.text, line.number);
    }

    private readList(indent: number): YamlValue[] {
        const items: YamlValue[] = [];
        for (let line = this.lines[this.index]; line?.indent === indent; line = this.lines[this.index]) {
            const dash = /^-(?:\s+|$)/.exec(line.text);
            if (!dash) break;
            const rest = line.text.slice(dash[0].length);
            if (!rest) {
                this.index++;
                items.push(this.readNested(indent, line));
            } else if (/^-\s/.test(rest) || keyPattern.test(rest)) {
                // `- name: web` opens a map whose other keys stand under `name`.
                const inner = indent + dash[0].length;
                this.lines[this.index] = {...line, indent: inner, text: rest};
                items.push(this.readBlock(inner));
            } else {
                this.index++;
                items.push(readScalar(rest, line.number));
            }
        }
        return items;
    }

    private readMap(indent: number): YamlMap {
        const map: YamlMap = {};
        for (let line = this.lines[this.index]; line && line.indent >= indent; line = this.lines[this.index]) {
            const key = keyPattern.exec(line.text);
            if (line.indent > indent || !key) {
                if (/^-(?:\s|$)/.test(line.text) && line.indent === indent) break;
                throw new YamlError(`yaml: line ${line.number}: did not find expected key`);
            }
            const name = unquote(key[1]);
            if (Object.hasOwn(map, name)) {
                throw new YamlError(`yaml: line ${line.number}: mapping key "${name}" already defined`);
            }
            const rest = line.text.slice(key[0].length);
            this.index++;
            if (/^[|>][+-]?$/.test(rest)) map[name] = this.readText(indent, line, rest);
            else map[name] = rest ? readScalar(rest, line.number) : this.readNested(indent, line, true);
        }
        return map;
    }

    /** What stands under a key or a dash; a list under a key may keep its indent. */
    private readNested(indent: number, owner: Line, isKey = false): YamlValue {
        const next = this.lines[this.index];
        if (!next || next.number <= owner.number) return null;
        if (next.indent > indent) return this.readBlock(next.indent);
        return isKey && next.indent === indent && /^-(?:\s|$)/.test(next.text) ? this.readList(indent) : null;
    }

    /** The lines of `key: |` as they are, with their comments. */
    private readText(indent: number, owner: Line, mark: string): string {
        const found: string[] = [];
        let end = owner.number;
        for (; end < this.source.length; end++) {
            const line = this.source[end];
            if (line.trim() && line.length - line.trimStart().length <= indent) break;
            found.push(line);
        }
        while (this.lines[this.index] && this.lines[this.index].number <= end) this.index++;
        const margin = Math.min(
            ...found.filter(line => line.trim()).map(line => line.length - line.trimStart().length),
        );
        const text = found.map(line => line.slice(margin)).join(mark.startsWith('|') ? '\n' : ' ');
        return text.trimEnd() + (mark.endsWith('-') ? '' : '\n');
    }
}

export const parseYaml = (text: string): YamlValue => new Reader(text).read();
