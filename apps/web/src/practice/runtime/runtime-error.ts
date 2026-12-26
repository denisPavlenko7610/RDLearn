import {messages} from '../../locales/index.ts';

const explanations: Readonly<Record<string, string>> = messages.practice.runtimeErrors;

/** Explains the innermost exception of the runner's stderr, or returns null for an unknown one. */
export function explainRuntimeError(stderr: string): string | null {
    const [, type, message] = [...stderr.matchAll(/---> (?:\w+\.)*(\w+Exception): ([^\r\n]*)/g)].at(-1) ?? [];
    if (!type || !Object.hasOwn(explanations, type)) return null;

    // The browser .NET build replaces system messages with resource keys; other text comes from the program.
    const ownMessage = /^(?:[A-Z][A-Za-z]*_\w+|Out of memory)/.test(message) ? '' : message.trim();
    return ownMessage ? messages.practice.ownErrorMessage(ownMessage) : explanations[type];
}
