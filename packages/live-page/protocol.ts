import type {PageGoal, PageProblem} from './goals.ts';
import {isLivePageKind, type LivePageKind} from './kinds.ts';

export const livePageChannel = 'rdlearn-live-page-v1';

/** From the site to the frame. */
export type LivePageRequest = {channel: typeof livePageChannel; id: string; kind: LivePageKind; source: string} & (
    | {type: 'show'}
    | {type: 'check'; goals: PageGoal[]}
);

/** From the frame to the site. */
export type LivePageReply = {channel: typeof livePageChannel} & (
    | {type: 'ready'}
    | {type: 'height'; height: number}
    | {type: 'console'; id: string; text: string}
    /** The code does not compile or has stopped with an error. */
    | {type: 'error'; id: string; message: string; line?: number}
    | {type: 'checked'; id: string; problems: (PageProblem | null)[]}
);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function isLivePageRequest(value: unknown): value is LivePageRequest {
    return (
        isRecord(value) &&
        value.channel === livePageChannel &&
        typeof value.id === 'string' &&
        typeof value.source === 'string' &&
        isLivePageKind(value.kind) &&
        (value.type === 'show' || (value.type === 'check' && Array.isArray(value.goals)))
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
        case 'error':
            return (
                typeof value.id === 'string' &&
                typeof value.message === 'string' &&
                (value.line === undefined || typeof value.line === 'number')
            );
        case 'checked':
            return (
                typeof value.id === 'string' &&
                Array.isArray(value.problems) &&
                value.problems.every(problem => problem === null || (isRecord(problem) && typeof problem.kind === 'string'))
            );
        default:
            return false;
    }
}
