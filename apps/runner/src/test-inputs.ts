export type Replacement = {from: string; to: string};

export function isReplacement(value: unknown): value is Replacement {
    if (typeof value !== 'object' || value === null) return false;
    const {from, to} = value as Record<string, unknown>;
    return typeof from === 'string' && from.length > 0 && typeof to === 'string';
}

/**
 * Finds the text a check has to replace but cannot: it must occur in the learner's code exactly once.
 * Returns undefined when every replacement can be applied.
 */
export function findUnusableInput(source: string, replacements: readonly Replacement[]): string | undefined {
    return replacements.find(({from}) => source.split(from).length !== 2)?.from;
}

/** Applies replacements found in the original source, so one never affects another. */
export function replaceInputs(source: string, replacements: readonly Replacement[]): string {
    return replacements
        .map(({from, to}) => ({start: source.indexOf(from), from, to}))
        .sort((left, right) => right.start - left.start)
        .reduce((code, {start, from, to}) => code.slice(0, start) + to + code.slice(start + from.length), source);
}
