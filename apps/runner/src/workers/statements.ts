/** Finds where a quoted text, a comment or a dollar-quoted body that starts here ends; nothing when none starts. */
function skipPart(source: string, start: number): number | undefined {
    const rest = source.slice(start);
    const [opening] = /^(?:--|\/\*|\$\w*\$|[eE]'|'|")/.exec(rest) ?? [];
    if (!opening) return undefined;
    // A digit or a letter before `$` or `E` makes them parts of a name.
    if (/^[$eE]/.test(opening) && /[\w$]/.test(source[start - 1] ?? '')) return undefined;
    const endOf = (index: number, length: number) => (index < 0 ? source.length : index + length);
    if (opening === '--') return endOf(source.indexOf('\n', start), 1);
    if (opening === '/*') {
        let depth = 0;
        for (const {0: mark, index} of rest.matchAll(/\/\*|\*\//g)) {
            depth += mark === '/*' ? 1 : -1;
            if (!depth) return start + index + 2;
        }
        return source.length;
    }
    if (opening.startsWith('$')) return endOf(source.indexOf(opening, start + opening.length), opening.length);
    const quoted =
        opening === '"' ? /^"(?:[^"]|"")*"/ : opening === "'" ? /^'(?:[^']|'')*'/ : /^[eE]'(?:[^'\\]|\\[\s\S]|'')*'/;
    return start + (quoted.exec(rest)?.[0].length ?? rest.length);
}

/** Splits a script by the semicolons that end statements; `start` is the place of the first word. */
export function splitStatements(source: string): {text: string; start: number}[] {
    const statements: {text: string; start: number}[] = [];
    let start = -1;
    let index = 0;
    const close = (end: number) => {
        if (start >= 0) statements.push({text: source.slice(start, end), start});
        start = -1;
    };
    while (index < source.length) {
        const end = skipPart(source, index);
        const isComment = /^(?:--|\/\*)/.test(source.slice(index, index + 2));
        if (source[index] === ';') close(index);
        else if (start < 0 && !isComment && /\S/.test(source[index])) start = index;
        index = end ?? index + 1;
    }
    close(source.length);
    return statements;
}
