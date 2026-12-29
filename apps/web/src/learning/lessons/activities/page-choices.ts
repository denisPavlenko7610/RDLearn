/** A place in the example where the learner picks a value, such as `justify-content: [[center|flex-end]]`. */
export interface PageChoice {
    label: string;
    options: string[];
}

const choicePattern = /\[\[([^\]\n]+)\]\]/g;

/** The first option is what the page starts with. */
export function readPageChoices(source: string): PageChoice[] {
    return [...source.matchAll(choicePattern)].map(match => {
        const line = source.slice(source.lastIndexOf('\n', match.index) + 1, match.index);
        const label = /([\w-]+)\s*[:=]\s*"?[^:;="]*$/.exec(line)?.[1] ?? '';
        return {label, options: match[1].split('|').map(option => option.trim())};
    });
}

export function applyPageChoices(source: string, picked: readonly string[]): string {
    let index = 0;
    return source.replace(choicePattern, () => picked[index++] ?? '');
}
