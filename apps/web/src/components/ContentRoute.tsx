import {startTransition, use, useEffect, useState, type ReactNode} from 'react';
import {Page, StateCard} from './Page';
import {Button} from './ui';
import {forgetContent, loadContent} from './content-cache.ts';
import {messages} from '../locales/index.ts';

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
    /** Shown when the address has no content. */
    missing?: ReactNode;
    fallbackHref?: string;
    fallbackLabel?: string;
}

/** Waits for the content in the nearest Suspense: a move between pages keeps the old page until the new one is ready. */
export function ContentRoute<T>({
    url,
    render,
    missing = <MissingContent />,
    fallbackHref = '/',
    fallbackLabel = messages.app.home,
}: ContentRouteProps<T>) {
    const [, setAttempt] = useState(0);
    const loaded = use(loadContent<T>(url));
    const failed = loaded.status === 'error';

    useEffect(() => {
        if (failed) return () => forgetContent(url);
    }, [failed, url]);

    if (loaded.status === 'ready') return render(loaded.content);
    if (loaded.status === 'missing') return missing;
    return (
        <Page>
            <StateCard icon="book" title={<p role="alert">{messages.app.loadMaterialError}</p>}>
                <Button
                    variant="primary"
                    onClick={() => {
                        forgetContent(url);
                        startTransition(() => setAttempt(value => value + 1));
                    }}
                >
                    {messages.app.retry}
                </Button>
                <a href={fallbackHref}>{fallbackLabel}</a>
            </StateCard>
        </Page>
    );
}
