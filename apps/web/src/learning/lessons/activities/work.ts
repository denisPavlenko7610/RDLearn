export interface WorkNote {
    title: string;
    text: string[];
    pros: string[];
    cons: string[];
    code?: {language: string; source: string};
}

/** Longer notes stop being an aside and belong in the lesson text. */
const maxTextLength = 600;

/**
 * ```` ```work ````: the first line is a title, then a paragraph or two about the topic in real projects,
 * `+ ` and `- ` lines for trade-offs and, after `--- csharp`, a short piece of code.
 */
export function parseWork(source: string): WorkNote | null {
    const [body, ...codeParts] = source.replace(/\r\n/g, '\n').split(/^--- /m);
    if (codeParts.length > 1) return null;
    const [title, ...lines] = body.trim().split('\n');
    const pick = (mark: string) => lines.filter(line => line.startsWith(mark)).map(line => line.slice(2).trim());
    const text = lines
        .filter(line => !/^[+-] /.test(line))
        .join('\n')
        .split(/\n{2,}/)
        .map(paragraph => paragraph.trim().replaceAll('\n', ' '))
        .filter(Boolean);
    const note: WorkNote = {title: title.trim(), text, pros: pick('+ '), cons: pick('- ')};
    if (!note.title || text.length === 0 || text.join('').length > maxTextLength) return null;
    if (codeParts.length === 0) return note;
    const [, language, code] = /^(\S+)\n([\s\S]+)$/.exec(codeParts[0]) ?? [];
    return code?.trim() ? {...note, code: {language, source: code.trimEnd()}} : null;
}
