import type {RunnerLanguage} from '../../../../packages/runner-protocol/languages.ts';

export const playgroundLanguages = ['csharp', 'python', 'lua', 'luau'] as const;
export type PlaygroundLanguage = (typeof playgroundLanguages)[number];

const languageStorageKey = 'rdlearn.playground-language';

const starterCode: Record<PlaygroundLanguage, string> = {
    csharp: `string name = "RDLearn";
Console.WriteLine($"Hello, {name}!");`,
    python: `name = "RDLearn"
print(f"Hello, {name}!")`,
    lua: `local name = "RDLearn"
print("Hello, " .. name .. "!")`,
    luau: `local name = "RDLearn"
print("Hello, " .. name .. "!")`,
};

export function isPlaygroundLanguage(language: unknown): language is PlaygroundLanguage {
    return typeof language === 'string' && (playgroundLanguages as readonly string[]).includes(language);
}

export function readPlaygroundLanguage(): PlaygroundLanguage {
    try {
        const language = typeof window === 'undefined' ? null : window.localStorage.getItem(languageStorageKey);
        return isPlaygroundLanguage(language) ? language : 'csharp';
    } catch {
        return 'csharp';
    }
}

export function savePlaygroundLanguage(language: PlaygroundLanguage): void {
    try {
        window.localStorage.setItem(languageStorageKey, language);
    } catch {
        // The choice remains available until the page is closed.
    }
}

export function playgroundStarterCode(language: PlaygroundLanguage): string {
    return starterCode[language];
}

export function playgroundDraftId(
    language: PlaygroundLanguage,
    transferredExampleId?: string,
    transferredLanguage?: RunnerLanguage,
): string {
    if (transferredExampleId) {
        if (language === transferredLanguage) return `lesson-example-${transferredExampleId}`;
        return `lesson-example-${transferredExampleId}@${language}`;
    }
    return language === 'csharp' ? 'prototype-csharp-add' : `prototype-${language}`;
}
