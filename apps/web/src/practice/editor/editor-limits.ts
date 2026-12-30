export const maxEditorSourceLength = 32_000;

/** A text that is already too long may only become shorter. */
export function isTooLong(length: number, previousLength: number): boolean {
    return length > maxEditorSourceLength && length > previousLength;
}
