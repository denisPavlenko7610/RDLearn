/**
 * Tells text that comes back from React after the learner typed it from text that was changed elsewhere, such as Reset.
 * React returns typed text with a delay; writing it into the editor then would undo newer keystrokes.
 */
export function createEditorSync() {
    let pending: string[] = [];
    return {
        /** The editor reported this text. */
        typed(value: string) {
            pending.push(value);
        },
        /** Returns true when the text was changed outside the editor and has to be written into it. */
        isExternal(value: string): boolean {
            const index = pending.lastIndexOf(value);
            // React may skip intermediate texts, so everything older than the returned one is settled too.
            pending = index < 0 ? [] : pending.slice(index + 1);
            return index < 0;
        },
    };
}
