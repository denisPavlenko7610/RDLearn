import {isLivePageKind, type LivePageKind} from '../../../../../packages/live-page/kinds.ts';

/** A page without scripts needs no frame of the runner: `undefined` means that the site draws it itself. */
export function findLivePageKind(language: string | undefined, source: string): LivePageKind | undefined {
    if (!isLivePageKind(language)) return undefined;
    return language === 'html' && !/<script\b/i.test(source) ? undefined : language;
}
