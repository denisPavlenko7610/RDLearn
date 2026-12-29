/** Parser of the `walk` lesson block: a text, and what each part of it is for. */

export interface CodeWalk {
    lines: string[];
    parts: {
        note: string;
        /** Places of its lines, counted from zero. */
        lines: number[];
    }[];
}

/** `1-3, 7` to places counted from zero; nothing when a line is not there. */
function readPlaces(text: string, total: number): number[] | null {
    const places: number[] = [];
    for (const item of text.split(',')) {
        const [, from, to = from] = /^\s*(\d+)(?:-(\d+))?\s*$/.exec(item) ?? [];
        if (!from || Number(from) < 1 || Number(to) > total || Number(from) > Number(to)) return null;
        for (let line = Number(from); line <= Number(to); line++) places.push(line - 1);
    }
    return places;
}

/** The text, `---`, then pairs of a note and `> 1-3, 7`, the lines it speaks of. */
export function parseWalk(source: string): CodeWalk | null {
    const [text, ...rest] = source.replace(/\r\n/g, '\n').split(/^---\n/m);
    const lines = text.trimEnd().split('\n');
    const notes = rest.join('---\n').trim().split('\n');
    if (!text.trim() || notes.length < 4 || notes.length % 2) return null;
    const parts: CodeWalk['parts'] = [];
    for (let index = 0; index < notes.length; index += 2) {
        const places = notes[index + 1].startsWith('> ') ? readPlaces(notes[index + 1].slice(2), lines.length) : null;
        if (!places || !notes[index].trim() || notes[index].startsWith('>')) return null;
        parts.push({note: notes[index].trim(), lines: places});
    }
    return {lines, parts};
}
