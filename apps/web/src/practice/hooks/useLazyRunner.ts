import {useCallback, useEffect, useRef, useState} from 'react';
import type {RunnerAction} from '../../../../../packages/runner-protocol/protocol.ts';
import {useRunner} from './useRunner';

/**
 * The .NET runtime is tens of megabytes, so it is downloaded only once the learner starts working with code.
 * An action chosen before the runner is ready waits for it.
 */
export function useLazyRunner(options: Parameters<typeof useRunner>[0]) {
    const runner = useRunner(options);
    const {ready, startupFailed, start, stop} = runner;
    const [requested, setRequested] = useState(false);
    const [waiting, setWaiting] = useState(false);
    const queued = useRef<RunnerAction | null>(null);

    const load = useCallback(() => setRequested(true), []);

    useEffect(() => {
        const action = queued.current;
        if (!ready || !action) return;
        queued.current = null;
        setWaiting(false);
        start(action);
    }, [ready, start]);

    const run = useCallback(
        (action: RunnerAction) => {
            setRequested(true);
            if (ready) {
                start(action);
                return;
            }
            queued.current = action;
            setWaiting(true);
        },
        [ready, start],
    );

    const cancel = useCallback(() => {
        if (!queued.current) {
            stop();
            return;
        }
        queued.current = null;
        setWaiting(false);
    }, [stop]);

    return {
        ...runner,
        requested,
        load,
        start: run,
        stop: cancel,
        busy: runner.busy || (waiting && !startupFailed),
    };
}
