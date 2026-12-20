import type {ReactNode} from 'react';

export function AppRouter({resolveRoute}: {resolveRoute: (path: string) => ReactNode}) {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    return resolveRoute(path) ?? (
        <main className="main-content">
            <h1>Страница не найдена</h1>
            <a href="/">Открыть лабораторию</a>
        </main>
    );
}
