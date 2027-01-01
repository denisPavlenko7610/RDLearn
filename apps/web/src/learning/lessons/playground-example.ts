import {isRunnerLanguage, type RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';

const storagePrefix = 'rdlearn.playground-example:';

type TransferStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface PlaygroundExample {
    source: string;
    language: RunnerLanguage;
}

function getSessionStorage(): TransferStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.sessionStorage;
    } catch {
        return undefined;
    }
}

function createTransferId(): string {
    try {
        return crypto.randomUUID();
    } catch {
        return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    }
}

export function savePlaygroundExample(
    source: string,
    language: RunnerLanguage,
    storage: TransferStorage | undefined = getSessionStorage(),
): string | undefined {
    if (!storage) return undefined;
    const id = createTransferId();
    try {
        storage.setItem(storagePrefix + id, JSON.stringify({source, language}));
        return id;
    } catch {
        return undefined;
    }
}

export function readPlaygroundExample(
    id: string,
    storage: TransferStorage | undefined = getSessionStorage(),
): PlaygroundExample | undefined {
    try {
        const value = storage?.getItem(storagePrefix + id);
        if (!value) return undefined;
        const parsed: unknown = JSON.parse(value);
        if (
            typeof parsed !== 'object' ||
            parsed === null ||
            !('source' in parsed) ||
            typeof parsed.source !== 'string' ||
            !('language' in parsed) ||
            typeof parsed.language !== 'string' ||
            !isRunnerLanguage(parsed.language)
        ) {
            return undefined;
        }
        return {source: parsed.source, language: parsed.language};
    } catch {
        return undefined;
    }
}

export function clearPlaygroundExample(id: string, storage: TransferStorage | undefined = getSessionStorage()): void {
    try {
        storage?.removeItem(storagePrefix + id);
    } catch {
        // A failed cleanup does not prevent opening the example.
    }
}

export function playgroundExamplePath(id: string): string {
    return '/playground?lessonExample=' + encodeURIComponent(id);
}