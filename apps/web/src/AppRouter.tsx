import type {ReactNode} from 'react';
import {messages} from './locales/index.ts';

export function AppRouter({resolveRoute}: {resolveRoute: (path: string) => ReactNode}) {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    return (
        resolveRoute(path) ?? (
            <main className="main-content">
                <h1>{messages.app.pageNotFound}</h1>
                <a href="/">{messages.app.openHome}</a>
            </main>
        )
    );
}
