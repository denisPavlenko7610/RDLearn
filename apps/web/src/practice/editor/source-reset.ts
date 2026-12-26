import {messages} from '../../locales/index.ts';

export function confirmSourceReset(
    source: string,
    initialCode: string,
    confirm: (message: string) => boolean,
): boolean {
    if (source === initialCode) return true;
    return confirm(messages.sourceReset);
}
