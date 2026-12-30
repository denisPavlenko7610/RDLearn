import {
    Fragment,
    isValidElement,
    Suspense,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useTransition,
    type ReactNode,
} from 'react';
import {AppShell} from '../components/shell/AppShell';
import {LoadingState, Page, StateCard} from '../components/Page';
import {preloadContent} from '../components/content-cache.ts';
import {trackNavigation} from '../infrastructure/analytics/analytics';
import {messages} from '../locales/index.ts';

interface Address {
    path: string;
    search: string;
}

function readAddress(): Address {
    return {path: window.location.pathname.replace(/\/+$/, '') || '/', search: window.location.search};
}

/** A link that another page of this site answers. */
function findInternalLink(event: Event): URL | undefined {
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download')) return undefined;
    if (anchor.target && anchor.target !== '_self') return undefined;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin || !['http:', 'https:'].includes(url.protocol)) return undefined;
    return url.pathname.startsWith('/api/') || url.pathname.startsWith('/content/') ? undefined : url;
}

/** Where the reader left every page of this tab, by the place in the history. */
const positions = new Map<unknown, number>();

const readerMoves = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/** The page still grows while the saved progress is read, so it is held in place until the reader moves it. */
function openAt(position: number): () => void {
    window.scrollTo(0, position);
    if (position === 0) return () => {};
    const observer = new ResizeObserver(() => window.scrollTo(0, position));
    const stop = () => {
        observer.disconnect();
        window.clearTimeout(timer);
        for (const move of readerMoves) window.removeEventListener(move, stop);
    };
    const timer = window.setTimeout(stop, 1500);
    for (const move of readerMoves) window.addEventListener(move, stop, {passive: true});
    observer.observe(document.body);
    return stop;
}

const loadingPage = (
    <Page loading>
        <LoadingState label={messages.app.loadingMaterial} />
    </Page>
);

/** Pages change in a transition: the old one stays on the screen until the new one has its code and content. */
export function AppRouter({resolveRoute}: {resolveRoute: (path: string) => ReactNode}) {
    const [address, setAddress] = useState(readAddress);
    const [moving, startMove] = useTransition();
    /** Undefined: the page itself knows where to open, for example at `#section`. */
    const nextPosition = useRef<number>(undefined);

    useEffect(() => {
        let currentPath = window.location.pathname;
        let entry: unknown = window.history.state?.entry;
        // The browser would scroll at once, while the old page is still on the screen.
        window.history.scrollRestoration = 'manual';
        const letBrowserScroll = () => (window.history.scrollRestoration = 'auto');
        window.addEventListener('pagehide', letBrowserScroll);
        const update = () => {
            if (window.location.pathname !== currentPath) {
                currentPath = window.location.pathname;
                trackNavigation();
            }
            startMove(() => setAddress(readAddress()));
        };
        const onPopState = () => {
            positions.set(entry, window.scrollY);
            entry = window.history.state?.entry;
            nextPosition.current = positions.get(entry);
            update();
        };
        const onClick = (event: MouseEvent) => {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            )
                return;
            const url = findInternalLink(event);
            if (!url) return;
            const samePage = url.pathname === window.location.pathname && url.search === window.location.search;
            if (samePage && url.hash) return;
            event.preventDefault();
            if (samePage) {
                window.scrollTo(0, 0);
                return;
            }
            positions.set(entry, window.scrollY);
            entry = Date.now();
            window.history.pushState({entry}, '', url.href);
            nextPosition.current = url.hash ? undefined : 0;
            update();
        };
        const onPointerOver = (event: PointerEvent) => {
            const url = findInternalLink(event);
            const route = url && resolveRoute(url.pathname);
            if (isValidElement<{url?: string}>(route) && route.props.url) void preloadContent(route.props.url);
        };
        document.addEventListener('click', onClick);
        document.addEventListener('pointerover', onPointerOver);
        window.addEventListener('popstate', onPopState);
        return () => {
            document.removeEventListener('click', onClick);
            document.removeEventListener('pointerover', onPointerOver);
            window.removeEventListener('popstate', onPopState);
            window.removeEventListener('pagehide', letBrowserScroll);
        };
    }, [resolveRoute]);

    useLayoutEffect(() => {
        const position = nextPosition.current;
        nextPosition.current = undefined;
        if (position !== undefined) return openAt(position);
    }, [address]);

    const {path, search} = address;
    if (path === '/start') return <Suspense fallback={loadingPage}>{resolveRoute(path)}</Suspense>;
    return (
        <AppShell path={path} moving={moving}>
            <Suspense fallback={loadingPage}>
                <Fragment key={path + search}>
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
                </Fragment>
            </Suspense>
        </AppShell>
    );
}
