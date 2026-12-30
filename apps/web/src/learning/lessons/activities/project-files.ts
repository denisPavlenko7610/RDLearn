/**
 * A file of the portfolio project: ```csharp file src/Beacon/Program.cs shows the whole new file,
 * ```csharp change src/Beacon/Program.cs shows a fragment whose lines start with "+", "-" or a space.
 */
export type ChangeMark = '+' | '-' | ' ';

interface MarkdownNode {
    type: string;
    meta?: string | null;
    value?: string;
    data?: {hProperties?: Record<string, unknown>};
    children?: MarkdownNode[];
}

/** Every line of a change keeps its sign in the first column. */
export function splitMarks(source: string): {code: string; marks: ChangeMark[]} {
    const lines = source.split(/\r?\n/);
    return {
        code: lines.map(line => line.slice(1)).join('\n'),
        marks: lines.map(line => (line[0] === '+' || line[0] === '-' ? line[0] : ' ')),
    };
}

/** What the learner takes into the editor: the new state of the fragment. */
export function newLines(code: string, marks: string): string {
    return code
        .split('\n')
        .filter((_, index) => marks[index] !== '-')
        .join('\n');
}

/** Takes the signs away before the code is highlighted; the file card reads them from `data-marks`. */
export function remarkProjectFiles() {
    return (tree: MarkdownNode) => {
        for (const node of tree.children ?? []) {
            if (node.type !== 'code' || !node.value || !node.meta?.startsWith('change ')) continue;
            const {code, marks} = splitMarks(node.value);
            node.value = code;
            node.data = {...node.data, hProperties: {...node.data?.hProperties, dataMarks: marks.join('')}};
        }
    };
}
