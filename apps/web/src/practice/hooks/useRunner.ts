import {useCallback, useLayoutEffect, useRef, useState} from 'react';
import type {RunnerAction, RunnerResult} from '../../learning/language-runner';
import {isRunnerMessage, runnerChannel} from '../../learning/runner-protocol';
import {isCurrentRunnerResponse} from '../../learning/runner-response';
import {messages} from '../../locales/index.ts';

const runnerOrigin = import.meta.env.VITE_RUNNER_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5174' : '');

export interface UseRunnerOptions {
    onResult: (result: RunnerResult) => void;
    getSource: () => string;
    getStdin: () => string;
    getTests: () => {name: string; expectedStdout: string}[];
}

export interface UseRunnerReturn {
    ready: boolean;
    startupFailed: boolean;
    isolated: boolean;
    busy: boolean;
    runnerOrigin: string;
    frameRef: React.RefObject<HTMLIFrameElement | null>;
    connectRunner: () => void;
    start: (action: RunnerAction) => void;
    stop: () => void;
}

export function useRunner(options: UseRunnerOptions): UseRunnerReturn {
    const {onResult, getSource, getStdin, getTests} = options;

    const [ready, setReady] = useState(false);
    const [startupFailed, setStartupFailed] = useState(false);
    const [isolated, setIsolated] = useState(false);
    const [busy, setBusy] = useState(false);

    const frameRef = useRef<HTMLIFrameElement>(null);
    const activeRequest = useRef<{id: string; action: RunnerAction; source: string} | null>(null);
    const requestTimeout = useRef<number | undefined>(undefined);

    const acceptResult = useCallback(
        (message: RunnerResult) => {
            const request = activeRequest.current;
            if (!request || !isCurrentRunnerResponse(request.id, message.id)) return;
            window.clearTimeout(requestTimeout.current);
            activeRequest.current = null;
            onResult(message);
            setBusy(false);
        },
        [onResult],
    );

    useLayoutEffect(() => {
        const handleMessage = (event: MessageEvent<unknown>) => {
            if (
                event.source !== frameRef.current?.contentWindow ||
                event.origin !== runnerOrigin ||
                !isRunnerMessage(event.data)
            )
                return;
            const message = event.data;
            if (message.type === 'loading' || message.type === 'startup-failure') {
                setReady(false);
                setStartupFailed(message.type === 'startup-failure');
                return;
            }
            if (message.type === 'ready') {
                setReady(true);
                setStartupFailed(false);
                setIsolated(message.parentStorageBlocked === true);
                return;
            }
            if (message.type === 'result') acceptResult(message);
            const activeRequestId = activeRequest.current?.id;
            if (message.type === 'failure' && activeRequestId && isCurrentRunnerResponse(activeRequestId, message.id)) {
                acceptResult({
                    id: activeRequestId,
                    status: 'runtime-error',
                    stdout: '',
                    stderr: message.message,
                    diagnostics: [],
                    tests: [],
                    durationMs: 0,
                });
            }
        };
        window.addEventListener('message', handleMessage);
        return () => {
            window.removeEventListener('message', handleMessage);
            window.clearTimeout(requestTimeout.current);
        };
    }, [acceptResult]);

    const connectRunner = useCallback(() => {
        setStartupFailed(false);
        frameRef.current?.contentWindow?.postMessage({channel: runnerChannel, type: 'hello'}, runnerOrigin);
    }, []);

    const start = useCallback(
        (action: RunnerAction) => {
            if (!ready || busy || activeRequest.current) return;
            const id = crypto.randomUUID();
            const source = getSource();
            activeRequest.current = {id, action, source};
            setBusy(true);
            frameRef.current?.contentWindow?.postMessage(
                {
                    channel: runnerChannel,
                    type: action,
                    id,
                    source,
                    stdin: getStdin(),
                    tests: getTests(),
                },
                runnerOrigin,
            );
            requestTimeout.current = window.setTimeout(() => {
                if (activeRequest.current?.id !== id) return;
                frameRef.current?.contentWindow?.postMessage(
                    {
                        channel: runnerChannel,
                        type: 'cancel',
                        id,
                    },
                    runnerOrigin,
                );
                acceptResult({
                    id,
                    status: 'timeout',
                    stdout: '',
                    stderr: messages.practice.timeoutError,
                    diagnostics: [],
                    tests: [],
                    durationMs: 30_000,
                });
            }, 30_000);
        },
        [ready, busy, getSource, getStdin, getTests, acceptResult],
    );

    const stop = useCallback(() => {
        const id = activeRequest.current?.id;
        if (!id) return;
        frameRef.current?.contentWindow?.postMessage({channel: runnerChannel, type: 'cancel', id}, runnerOrigin);
        acceptResult({
            id,
            status: 'cancelled',
            stdout: '',
            stderr: messages.practice.cancelledError,
            diagnostics: [],
            tests: [],
            durationMs: 0,
        });
    }, [acceptResult]);

    return {
        ready,
        startupFailed,
        isolated,
        busy,
        runnerOrigin,
        frameRef,
        connectRunner,
        start,
        stop,
    };
}
