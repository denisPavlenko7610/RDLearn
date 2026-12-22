import {useEffect, useState, type ReactNode} from 'react';
import {Button} from './ui';
import {messages} from '../locales/index.ts';

type LoadState<T> = {status: 'loading' | 'missing' | 'error'} | {status: 'ready'; content: T};

function MissingContent() {
    return (
        <main className="lesson-preview">
            <h1>{messages.app.materialNotFound}</h1>
            <a href="/learn">{messages.app.catalogLink}</a>
        </main>
    );
}

export interface ContentRouteProps<T> {
    url: string;
    render: (content: T) => ReactNode;
    fallbackHref?: string;
    fallbackLabel?: string;
}

export function ContentRoute<T>({
    url,
    render,
    fallbackHref = '/',
    fallbackLabel = messages.app.home,
}: ContentRouteProps<T>) {
    const [state, setState] = useState<LoadState<T>>({status: 'loading'});
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        void fetch(url, {signal: controller.signal})
            .then(async response => {
                if (response.status === 404) {
                    if (!controller.signal.aborted) setState({status: 'missing'});
                    return;
                }
                if (!response.ok) throw new Error('Content request failed.');
                const content = (await response.json()) as T;
                if (!controller.signal.aborted) setState({status: 'ready', content});
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({status: 'error'});
            });
        return () => controller.abort();
    }, [url, retry]);

    if (state.status === 'ready') return render(state.content);
    if (state.status === 'missing') return <MissingContent />;
    if (state.status === 'error')
        return (
            <main className="lesson-preview">
                <p role="alert">{messages.app.loadMaterialError}</p>
                <Button
                    onClick={() => {
                        setState({status: 'loading'});
                        setRetry(value => value + 1);
                    }}
                >
                    {messages.app.retry}
                </Button>
                <p>
                    <a href={fallbackHref}>{fallbackLabel}</a>
                </p>
            </main>
        );
    return (
        <main className="lesson-preview" role="status">
            {messages.app.loadingMaterial}
        </main>
    );
}
