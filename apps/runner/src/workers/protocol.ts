import {isRunnerResult, type RunnerResult} from '../../../../packages/runner-protocol/protocol.ts';

export interface WorkerResult extends RunnerResult {
    /** The runtime is damaged; the frame replaces the worker before the next request. */
    restartRequired?: true;
}

export function isWorkerLifecycleMessage(value: unknown): value is {type: 'startup-ready' | 'startup-failure'} {
    return (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value) &&
        'type' in value &&
        (value.type === 'startup-ready' || value.type === 'startup-failure')
    );
}

export function isWorkerResult(value: unknown): value is WorkerResult {
    if (!isRunnerResult(value)) return false;
    const {restartRequired} = value as RunnerResult & {restartRequired?: unknown};
    return restartRequired === undefined || restartRequired === true;
}
