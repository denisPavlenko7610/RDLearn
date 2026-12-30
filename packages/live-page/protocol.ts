import type {PageGoal, PageProblem} from './goals.ts';
import {isLivePageKind, type LivePageKind} from './kinds.ts';

export const livePageChannel = 'rdlearn-live-page-v1';

/** From the site to the frame: one request for one frame, so that nothing is left from the previous run. */
export type LivePageRequest = {channel: typeof livePageChannel; id: string; kind: LivePageKind; source: string} & (
    {type: 'show'} | {type: 'check'; goal: PageGoal}
);

/** A request of the page to its `server.ts`. It is told twice: when it leaves and when it ends. */
export interface NetworkEntry {
    number: number;
    method: string;
    path: string;
    status?: number;
    failure?: 'aborted' | 'lost';
    ms?: number;
}

/** From the frame to the site. */
export type LivePageReply = {channel: typeof livePageChannel} & (
    | {type: 'ready'}
    | {type: 'height'; height: number}
    | {type: 'console'; id: string; text: string}
    | {type: 'network'; id: string; entry: NetworkEntry}
    /** The code does not compile or has stopped with an error. */
    | {type: 'error'; id: string; message: string; line?: number}
    | {type: 'checked'; id: string; problem: PageProblem | null}
);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function isLivePageRequest(value: unknown): value is LivePageRequest {
    return (
        isRecord(value) &&
        value.channel === livePageChannel &&
        typeof value.id === 'string' &&
        typeof value.source === 'string' &&
        isLivePageKind(value.kind) &&
        (value.type === 'show' || (value.type === 'check' && isRecord(value.goal)))
    );
}

/** The frame runs the learner's code, so its messages may be anything. */
export function isLivePageReply(value: unknown): value is LivePageReply {
    if (!isRecord(value) || value.channel !== livePageChannel) return false;
    switch (value.type) {
        case 'ready':
            return true;
        case 'height':
            return typeof value.height === 'number' && Number.isFinite(value.height);
        case 'console':
            return typeof value.id === 'string' && typeof value.text === 'string';
        case 'network':
            return (
                typeof value.id === 'string' &&
                isRecord(value.entry) &&
                typeof value.entry.number === 'number' &&
                typeof value.entry.method === 'string' &&
                typeof value.entry.path === 'string' &&
                (value.entry.status === undefined || typeof value.entry.status === 'number') &&
                (value.entry.failure === undefined || typeof value.entry.failure === 'string') &&
                (value.entry.ms === undefined || typeof value.entry.ms === 'number')
            );
        case 'error':
            return (
                typeof value.id === 'string' &&
                typeof value.message === 'string' &&
                (value.line === undefined || typeof value.line === 'number')
            );
        case 'checked':
            return (
                typeof value.id === 'string' &&
                (value.problem === null || (isRecord(value.problem) && typeof value.problem.kind === 'string'))
            );
        default:
            return false;
    }
}
