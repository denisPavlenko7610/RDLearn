export const editorFontSizes = [12, 14, 16, 18] as const;

export type EditorFontSize = (typeof editorFontSizes)[number];

type FontSizeStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.editor-font-size';

function getBrowserStorage(): FontSizeStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

function isEditorFontSize(value: number): value is EditorFontSize {
    return editorFontSizes.some(fontSize => fontSize === value);
}

export function readEditorFontSize(storage: FontSizeStorage | undefined = getBrowserStorage()): EditorFontSize {
    try {
        const storedValue = storage?.getItem(storageKey);
        const fontSize = storedValue === null || storedValue === undefined ? Number.NaN : Number(storedValue);
        return isEditorFontSize(fontSize) ? fontSize : 14;
    } catch {
        return 14;
    }
}

export function saveEditorFontSize(
    fontSize: EditorFontSize,
    storage: FontSizeStorage | undefined = getBrowserStorage(),
): void {
    try {
        if (isEditorFontSize(fontSize)) storage?.setItem(storageKey, String(fontSize));
    } catch {
        // Keep the in-memory preference usable when browser storage is unavailable.
    }
}
