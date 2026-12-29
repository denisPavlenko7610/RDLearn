/** Editors of a real terminal need the whole screen, so here a file is edited beside the log. */
const editors = ['nano', 'vim', 'vi', 'notepad', 'code'];
const call = new RegExp(`^(?:${editors.join('|')})\\s+("[^"]+"|[^\\s"'|&;<>$*]+)(?:\\s+--text\\s+(".*"))?$`, 'i');

export const maxEditorLength = 10_000;

export interface Edit {
    /** What the learner typed; the text itself stays out of the log. */
    command: string;
    path: string;
    text?: string;
}

/** `nano plan.txt` opens a file, `nano plan.txt --text "..."` keeps what was saved. */
export function readEdit(line: string): Edit | undefined {
    const [, name, saved] = call.exec(line.trim()) ?? [];
    if (!name) return undefined;
    const path = name.replace(/^"|"$/g, '');
    if (saved === undefined) return {command: line.trim(), path};
    try {
        const text: unknown = JSON.parse(saved);
        const command = line.slice(0, line.indexOf('--text')).trim();
        return typeof text === 'string' ? {command, path, text} : undefined;
    } catch {
        return undefined;
    }
}

export const writeEdit = (command: string, text: string) => `${command} --text ${JSON.stringify(text)}`;
