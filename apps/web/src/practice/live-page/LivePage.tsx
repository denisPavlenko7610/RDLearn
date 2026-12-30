import {useEffect, useRef, useState} from 'react';
import {type LivePageKind} from '../../../../../packages/live-page/kinds.ts';
import {livePageChannel, type LivePageRequest, type NetworkEntry} from '../../../../../packages/live-page/protocol.ts';
import {messages} from '../../locales/index.ts';
import {livePageSandbox, livePageTarget, livePageUrl, readLivePageReply} from './live-page-frame.ts';
import '../web-page/web-page.css';
import './live-page.css';

const minHeight = 64;
const maxHeight = 560;
const maxConsoleLines = 100;
const maxRequests = 50;

/** The second message about a request replaces the first one. */
function addRequest(requests: NetworkEntry[], entry: NetworkEntry): NetworkEntry[] {
    const others = requests.filter(({number}) => number !== entry.number);
    return [...others, entry].sort((a, b) => a.number - b.number).slice(-maxRequests);
}

/**
 * Runs a page with scripts or a component. The code changes only when the learner asks for it: a half-typed loop must
 * not run, and an endless one must not come back after a reload.
 */
export function LivePage(props: {source: string; kind: LivePageKind; title: string}) {
    // A new page for every run: nothing is left from the previous code.
    return <LivePageRun key={props.source} {...props} />;
}

function LivePageRun({source, kind, title}: {source: string; kind: LivePageKind; title: string}) {
    const text = messages.practice.livePage;
    const frame = useRef<HTMLIFrameElement>(null);
    const [ready, setReady] = useState(false);
    const [height, setHeight] = useState(minHeight);
    const [lines, setLines] = useState<string[]>([]);
    const [requests, setRequests] = useState<NetworkEntry[]>([]);
    const [error, setError] = useState<{message: string; line?: number}>();
    const requestId = useRef('');

    useEffect(() => {
        const listen = (event: MessageEvent<unknown>) => {
            const reply = readLivePageReply(event, frame.current);
            if (!reply) return;
            if (reply.type === 'ready') setReady(true);
            else if (reply.type === 'height') setHeight(Math.min(Math.max(reply.height, minHeight), maxHeight));
            else if (reply.id !== requestId.current) return;
            else if (reply.type === 'console') setLines(old => [...old, reply.text].slice(-maxConsoleLines));
            else if (reply.type === 'network') setRequests(old => addRequest(old, reply.entry));
            else if (reply.type === 'error') setError({message: reply.message, line: reply.line});
        };
        window.addEventListener('message', listen);
        return () => window.removeEventListener('message', listen);
    }, []);

    useEffect(() => {
        if (!ready) return;
        requestId.current = crypto.randomUUID();
        setLines([]);
        setRequests([]);
        setError(undefined);
        const request: LivePageRequest = {channel: livePageChannel, id: requestId.current, type: 'show', kind, source};
        frame.current?.contentWindow?.postMessage(request, livePageTarget);
    }, [ready, kind, source]);

    if (!livePageUrl) return <p>{text.unavailable}</p>;
    return (
        <div className="live-page">
            <div className="page-frame">
                <iframe
                    ref={frame}
                    title={title}
                    sandbox={livePageSandbox}
                    src={livePageUrl}
                    style={{height, width: '100%'}}
                />
            </div>
            <div aria-live="polite">
                {!ready && <p className="live-page-note">{text.loading}</p>}
                {error && (
                    <p className="live-page-error">
                        {error.line === undefined ? error.message : text.errorAt(error.line, error.message)}
                    </p>
                )}
                {requests.length > 0 && (
                    <>
                        <p className="live-page-note">{text.requests}</p>
                        <ul className="live-page-requests">
                            {requests.map(({number, method, path, status, failure, ms}) => (
                                <li
                                    key={number}
                                    data-result={failure ?? (status && status >= 400 ? 'refused' : undefined)}
                                >
                                    <span>
                                        {method} {path}
                                    </span>
                                    <span>{failure ? text.failures[failure] : (status ?? text.waiting)}</span>
                                    <span>{ms === undefined ? '' : text.duration(ms)}</span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                {lines.length > 0 && (
                    <>
                        <p className="live-page-note">{text.console}</p>
                        <pre className="live-page-console">{lines.join('\n')}</pre>
                    </>
                )}
            </div>
        </div>
    );
}
