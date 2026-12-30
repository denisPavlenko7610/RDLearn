export interface SourceFile {
    name: string;
    source: string;
    /** The line of the whole text where the file starts, counted from zero. */
    firstLine: number;
}

const marker = /^(?:\/\/|<!--)\s+([\w-]+(?:\.(?:test|spec))?\.(?:vue|html|tsx?|jsx?))(?:\s+-->)?\s*$/;

/** One text holds several files: `// Card.tsx` or `<!-- Card.vue -->` alone on a line starts the next one. */
export function splitFiles(text: string, mainName: string): SourceFile[] {
    const files: SourceFile[] = [];
    let lines: string[] = [];
    let name = mainName;
    let firstLine = 0;
    const finish = () => {
        if (lines.some(line => line.trim())) files.push({name, source: lines.join('\n'), firstLine});
    };
    text.replaceAll('\r\n', '\n')
        .split('\n')
        .forEach((line, index) => {
            const next = marker.exec(line)?.[1];
            if (!next) {
                lines.push(line);
                return;
            }
            finish();
            lines = [];
            name = next;
            firstLine = index + 1;
        });
    finish();
    return files;
}
