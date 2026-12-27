import {useEffect, useState, type ReactNode} from 'react';
import {AppShell} from '../components/shell/AppShell';
import {Page, StateCard} from '../components/Page';
import {trackNavigation} from '../infrastructure/analytics/analytics';
import {messages} from '../locales/index.ts';

export function AppRouter({resolveRoute}: {resolveRoute: (path: string) => ReactNode}) {
    const [path, setPath] = useState(() => window.location.pathname.replace(/\/+$/, '') || '/');

    useEffect(() => {
        let currentPath = window.location.pathname;
        const updatePath = () => {
            const nextPath = window.location.pathname;
            if (nextPath !== currentPath) {
                currentPath = nextPath;
                trackNavigation();
            }
            setPath(nextPath.replace(/\/+$/, '') || '/');
        };
        const onClick = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
            if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
            const url = new URL(anchor.href, window.location.href);
            if (url.origin !== window.location.origin || !['http:', 'https:'].includes(url.protocol)) return;
            if (url.pathname === window.location.pathname) return;
            if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/content/')) return;
            event.preventDefault();
            window.history.pushState(null, '', url.href);
            updatePath();
            if (!url.hash) window.scrollTo(0, 0);
        };
        document.addEventListener('click', onClick);
        window.addEventListener('popstate', updatePath);
        return () => {
            document.removeEventListener('click', onClick);
            window.removeEventListener('popstate', updatePath);
        };
    }, []);

    if (path === '/start') return resolveRoute(path);
    return (
        <AppShell key={path} path={path}>
            {resolveRoute(path) ?? (
                <Page crumbs={[{label: messages.app.pageNotFound}]}>
                    <StateCard icon="search" title={<h1>{messages.app.pageNotFound}</h1>}>
                        <p>{messages.app.pageNotFoundHint}</p>
                        <a className="button-primary" href="/">{messages.app.openHome}</a>
                    </StateCard>
                </Page>
            )}
        </AppShell>
    );
}
