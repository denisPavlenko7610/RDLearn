export interface SourceFile {
    name: string;
    text: string;
    /** Lines of the learner's text before this file. */
    offset: number;
}

/** `// robot.h` on its own line starts another file when the program includes its own headers. */
export function splitFiles(source: string, extension: string): SourceFile[] {
    const main = `main.${extension}`;
    if (!/^[ \t]*#[ \t]*include[ \t]*"/m.test(source)) return [{name: main, text: source, offset: 0}];
    const files: SourceFile[] = [];
    source.split('\n').forEach((line, index) => {
        const name = /^\/\/ ([\w-]+\.(?:h|hpp|c|cpp))\s*$/.exec(line)?.[1];
        if (name) files.push({name, text: '', offset: index + 1});
        else {
            if (!files.length) files.push({name: main, text: '', offset: 0});
            files[files.length - 1].text += line + '\n';
        }
    });
    return files.filter(({text}) => text.trim());
}
