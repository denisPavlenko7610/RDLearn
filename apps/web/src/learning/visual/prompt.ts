/** Parser of the `prompt` lesson block: a request to an assistant that the learner puts together from parts. */

export interface PromptPart {
    name: string;
    text: string;
    /** What the assistant does when the part is missing, and when it is there. */
    without: string;
    with: string;
}

export interface PromptPicture {
    task: string;
    parts: PromptPart[];
    caption: string;
}

/** The task, `---`, lines `name | text | without | with`, then `> caption`. */
export function parsePrompt(source: string): PromptPicture | null {
    const [task, rest = ''] = source.replace(/\r\n/g, '\n').split(/^---\n/m);
    const lines = rest.trim().split('\n');
    const caption = /^> (.+)$/.exec(lines.pop() ?? '')?.[1];
    const parts = lines.map(line => line.split('|').map(cell => cell.trim()));
    if (!task.trim() || !caption || parts.length < 2 || parts.length > 6) return null;
    if (parts.some(cells => cells.length !== 4 || cells.some(cell => !cell))) return null;
    return {
        task: task.trim(),
        parts: parts.map(([name, text, without, present]) => ({name, text, without, with: present})),
        caption,
    };
}
