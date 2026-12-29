import {createContext, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useRunner} from '../../practice/hooks/useRunner';
import type {RunnerLanguage, RunnerResult} from '../../../../../packages/runner-protocol/protocol.ts';

export interface LessonRunner {
    language: RunnerLanguage;
    /** The example that is loading or running now; only one runs at a time. */
    activeId: string | null;
    results: Readonly<Record<string, RunnerResult>>;
    ready: boolean;
    startupFailed: boolean;
    /** `input` holds the requests to an ASP.NET Core server. */
    run: (id: string, source: string, input?: string) => void;
    stop: () => void;
    retry: () => void;
    /** Downloads the runner before the first run. */
    preload: () => void;
}

export const LessonRunnerContext = createContext<LessonRunner | null>(null);

const noTests = () => [];

/** Runs lesson examples in one shared runner, which is not downloaded until the first run. */
export function useLessonRunner(language: RunnerLanguage, database?: string) {
    const [mounted, setMounted] = useState(false);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [results, setResults] = useState<Record<string, RunnerResult>>({});
    const active = useRef<{id: string; source: string; input: string; started: boolean} | null>(null);

    const getSource = useCallback(() => active.current?.source ?? '', []);
    const getStdin = useCallback(() => active.current?.input ?? '', []);
    const onResult = useCallback((result: RunnerResult) => {
        const id = active.current?.id;
        if (!id) return;
        active.current = null;
        setActiveId(null);
        setResults(previous => ({...previous, [id]: result}));
    }, []);
    const runner = useRunner({onResult, getSource, getStdin, getTests: noTests, language, database});
    const {ready, startupFailed, start, stop: stopRunner, connectRunner} = runner;

    useEffect(() => {
        if (!ready || !activeId || !active.current || active.current.started) return;
        active.current.started = true;
        start('run');
    }, [ready, activeId, start]);

    const run = useCallback((id: string, source: string, input = '') => {
        if (active.current) return;
        active.current = {id, source, input, started: false};
        setMounted(true);
        setActiveId(id);
    }, []);
    const stop = useCallback(() => {
        if (active.current?.started) {
            stopRunner();
            return;
        }
        active.current = null;
        setActiveId(null);
    }, [stopRunner]);

    const preload = useCallback(() => setMounted(true), []);

    const lessonRunner = useMemo<LessonRunner>(
        () => ({language, activeId, results, ready, startupFailed, run, stop, retry: connectRunner, preload}),
        [language, activeId, results, ready, startupFailed, run, stop, connectRunner, preload],
    );
    return {
        lessonRunner,
        frame:
            mounted && runner.runnerOrigin
                ? {ref: runner.attachFrame, src: runner.runnerOrigin, onLoad: connectRunner}
                : null,
    };
}
