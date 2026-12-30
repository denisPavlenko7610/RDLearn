import {findExercisePack} from '../learning/content/exercise-packs.ts';

export type LoadedContent<T> = {status: 'missing' | 'error'} | {status: 'ready'; content: T};

/** Content does not change while the tab is open, so every address is asked once. */
const requests = new Map<string, Promise<LoadedContent<unknown>>>();

const exercisePath = '/api/v1/exercises/';

async function request(url: string): Promise<LoadedContent<unknown>> {
    const pack = url.startsWith(exercisePath) ? findExercisePack(url.slice(exercisePath.length)) : undefined;
    try {
        const response = await fetch(pack?.url ?? url);
        if (response.status === 404) return {status: 'missing'};
        if (!response.ok) return {status: 'error'};
        const file: unknown = await response.json();
        const content = pack ? (file as Record<string, unknown>)[pack.key] : file;
        return content ? {status: 'ready', content} : {status: 'missing'};
    } catch {
        return {status: 'error'};
    }
}

export function loadContent<T>(url: string): Promise<LoadedContent<T>> {
    const known = requests.get(url) ?? request(url);
    requests.set(url, known);
    return known as Promise<LoadedContent<T>>;
}

export function forgetContent(url: string): void {
    requests.delete(url);
}

/** The reader is about to open the link. A failure stays silent: the page itself will ask again. */
export async function preloadContent(url: string): Promise<void> {
    if (requests.has(url)) return;
    if ((await loadContent(url)).status === 'error') forgetContent(url);
}
