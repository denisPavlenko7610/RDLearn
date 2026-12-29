import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {
    isRunnerMessage,
    runnerChannel,
    type ConsoleOutputTest,
    type RunnerAction,
    type RunnerLanguage,
    type RunnerRequest,
    type RunnerResult,
} from '../../../../../packages/runner-protocol/protocol.ts';
import {isCurrentRunnerResponse} from '../runtime/runner-response';
import {messages} from '../../locales/index.ts';

/** The frame answers hello at once; silence means that it did not load or speaks another protocol version. */
const helloRetryMs = 5_000;
const handshakeTimeoutMs = 15_000;
const runnerOrigin = import.meta.env.VITE_RUNNER_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5174' : '');

export interface UseRunnerOptions {
    onResult: (result: RunnerResult) => void;
    getSource: () => string;
    getStdin: () => string;
    getTests: () => ConsoleOutputTest[];
    language?: RunnerLanguage;
    /** Statements that create the tables of an SQL exercise. */
    database?: string;
}

export interface UseRunnerReturn {
    ready: boolean;
    startupFailed: boolean;
    isolated: boolean;
    busy: boolean;
    runnerOrigin: string;
    /** The iframe's ref; attaching it starts the wait for the runner. */
    attachFrame: (frame: HTMLIFrameElement | null) => void;
    connectRunner: () => void;
    start: (action: RunnerAction) => void;
    stop: () => void;
}

export function useRunner(options: UseRunnerOptions): UseRunnerReturn {
    const {onResult, getSource, getStdin, getTests, language = 'csharp', database} = options;

    const [ready, setReady] = useState(false);
    const [startupFailed, setStartupFailed] = useState(false);
    const [isolated, setIsolated] = useState(false);
    const [busy, setBusy] = useState(false);

    const frameRef = useRef<HTMLIFrameElement>(null);
    const activeRequest = useRef<{ id: string; action: RunnerAction; source: string } | null>(null);
    const requestTimeout = useRef<number | undefined>(undefined);
    const handshakeTimeout = useRef<number | undefined>(undefined);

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

    const acceptLatestResult = useRef(acceptResult);
    useLayoutEffect(() => {
        acceptLatestResult.current = acceptResult;
    }, [acceptResult]);

    useLayoutEffect(() => {
        const handleMessage = (event: MessageEvent<unknown>) => {
            if (
                event.source !== frameRef.current?.contentWindow ||
                event.origin !== runnerOrigin ||
                !isRunnerMessage(event.data)
            )
                return;
            const message = event.data;
            window.clearTimeout(handshakeTimeout.current);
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
                    environmentFailure: true,
                    stdout: '',
                    stderr: message.message,
                    diagnostics: [],
                    tests: [],
                    durationMs: 0,
                } as RunnerResult & {environmentFailure: true});
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [acceptResult]);

    // Separate from the listener: that one is replaced on every render, which must not cancel the timers.
    useEffect(
        () => () => {
            window.clearTimeout(requestTimeout.current);
            window.clearTimeout(handshakeTimeout.current);
        },
        [],
    );

    const sendHello = useCallback(() => {
        const request: RunnerRequest = {channel: runnerChannel, type: 'hello', language};
        frameRef.current?.contentWindow?.postMessage(request, runnerOrigin);
    }, [language]);

    // WebKit sometimes does not report that the iframe has loaded, so the wait does not depend on that event.
    const awaitRunner = useCallback(() => {
        window.clearTimeout(handshakeTimeout.current);
        handshakeTimeout.current = window.setTimeout(() => {
            sendHello();
            handshakeTimeout.current = window.setTimeout(
                () => setStartupFailed(true),
                handshakeTimeoutMs - helloRetryMs,
            );
        }, helloRetryMs);
    }, [sendHello]);

    const attachFrame = useCallback(
        (frame: HTMLIFrameElement | null) => {
            frameRef.current = frame;
            if (frame) awaitRunner();
        },
        [awaitRunner],
    );

    const connectRunner = useCallback(() => {
        setStartupFailed(false);
        sendHello();
        awaitRunner();
    }, [sendHello, awaitRunner]);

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
                    database,
                    tests: getTests(),
                } satisfies RunnerRequest,
                runnerOrigin,
            );
            requestTimeout.current = window.setTimeout(() => {
                if (activeRequest.current?.id !== id) return;
                frameRef.current?.contentWindow?.postMessage(
                    {
                        channel: runnerChannel,
                        type: 'cancel',
                        id,
                    } satisfies RunnerRequest,
                    runnerOrigin,
                );
                acceptLatestResult.current({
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
        [ready, busy, getSource, getStdin, getTests, database],
    );

    const stop = useCallback(() => {
        const id = activeRequest.current?.id;
        if (!id) return;
        const request: RunnerRequest = {channel: runnerChannel, type: 'cancel', id};
        frameRef.current?.contentWindow?.postMessage(request, runnerOrigin);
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
        attachFrame,
        connectRunner,
        start,
        stop,
    };
}