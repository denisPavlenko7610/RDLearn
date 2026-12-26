import type {ReactNode} from 'react';
import {AppShell} from '../components/shell/AppShell';
import {Page, StateCard} from '../components/Page';
import {messages} from '../locales/index.ts';

export function AppRouter({resolveRoute}: {resolveRoute: (path: string) => ReactNode}) {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    // The introduction has no menu: until the first program nothing else is offered.
    if (path === '/start') return resolveRoute(path);
    return (
        <AppShell path={path}>
            {resolveRoute(path) ?? (
                <Page crumbs={[{label: messages.app.pageNotFound}]}>
                    <StateCard icon="search" title={<h1>{messages.app.pageNotFound}</h1>}>
                        <p>{messages.app.pageNotFoundHint}</p>
                        <a className="button-primary" href="/">
                            {messages.app.openHome}
                        </a>
                    </StateCard>
                </Page>
            )}
        </AppShell>
    );
}
