import {useEffect, useState, type ReactNode} from 'react';
import {LoadingState, Page, StateCard} from './Page';
import {Button} from './ui';
import {messages} from '../locales/index.ts';

type LoadState<T> = {status: 'loading' | 'missing' | 'error'} | {status: 'ready'; content: T};

/** Content does not change while the tab is open, so a visited page opens without a loading screen. */
const loaded = new Map<string, unknown>();

export function MissingContent() {
    return (
        <Page>
            <StateCard icon="search" title={<h1>{messages.app.materialNotFound}</h1>}>
                <a className="button-primary" href="/learn">
                    {messages.app.catalogLink}
                </a>
            </StateCard>
        </Page>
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
    const [state, setState] = useState<LoadState<T>>(() =>
        loaded.has(url) ? {status: 'ready', content: loaded.get(url) as T} : {status: 'loading'},
    );
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        if (loaded.has(url)) return;
        const controller = new AbortController();
        void fetch(url, {signal: controller.signal})
            .then(async response => {
                if (response.status === 404) {
                    if (!controller.signal.aborted) setState({status: 'missing'});
                    return;
                }
                if (!response.ok) throw new Error('Content request failed.');
                const content = (await response.json()) as T;
                loaded.set(url, content);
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
            <Page>
                <StateCard icon="book" title={<p role="alert">{messages.app.loadMaterialError}</p>}>
                    <Button
                        variant="primary"
                        onClick={() => {
                            setState({status: 'loading'});
                            setRetry(value => value + 1);
                        }}
                    >
                        {messages.app.retry}
                    </Button>
                    <a href={fallbackHref}>{fallbackLabel}</a>
                </StateCard>
            </Page>
        );
    return (
        <Page loading>
            <LoadingState label={messages.app.loadingMaterial} />
        </Page>
    );
}
