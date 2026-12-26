export const maxSourceLength = 32_000;

export function isSourceWithinLimit(source: unknown): source is string {
    return typeof source === 'string' && source.length <= maxSourceLength;
}