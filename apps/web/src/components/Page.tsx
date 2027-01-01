import {Fragment, useEffect, type ReactNode} from 'react';
import {messages} from '../locales/index.ts';
import {toggleTheme} from '../appearance/theme';
import {useTheme} from '../appearance/use-theme';
import {CloudAccountMenu} from './shell/CloudAccountMenu';
import type {CompanionName} from '../learning/story/companion-talk';
import {CharacterArt} from './companions/CharacterArt';
import {Icon, type IconName} from './Icon';

export interface Crumb {
    label: string;
    href?: string;
}

export interface PageProps {
    crumbs?: Crumb[];
    /** Extra information shown in the top bar, for example the runner state. */
    status?: ReactNode;
    /** Overrides the browser tab title derived from the last crumb. */
    documentTitle?: string;
    className?: string;
    /** Sky behind the page, see learning/scene.ts. */
    scene?: string;
    /** A stand-in until the real page is ready. It is replaced as a whole, so nothing opens on it by itself. */
    loading?: boolean;
    children: ReactNode;
}

export function Page({crumbs = [], status, documentTitle, className, scene, loading = false, children}: PageProps) {
    const [theme, setTheme] = useTheme();
    const themeLabel = theme === 'dark' ? messages.shell.enableLightTheme : messages.shell.enableDarkTheme;

    const currentPage = crumbs.at(-1)?.label;

    useEffect(() => {
        document.title = documentTitle ?? (currentPage ? `${currentPage} — RDLearn` : messages.app.documentTitle);
    }, [currentPage, documentTitle]);

    return (
        <>
            <header className="shell-topbar">
                <nav className="shell-crumbs" aria-label={messages.shell.breadcrumbs}>
                    {crumbs.map((crumb, index) => (
                        <Fragment key={crumb.label}>
                            {index > 0 && <span aria-hidden="true">/</span>}
                            {crumb.href ? (
                                <a href={crumb.href}>{crumb.label}</a>
                            ) : (
                                <strong aria-current="page">{crumb.label}</strong>
                            )}
                        </Fragment>
                    ))}
                </nav>
                <div className="shell-actions">
                    {status}
                    <CloudAccountMenu offer={!loading} />
                    <button
                        type="button"
                        className="shell-icon-button"
                        aria-label={themeLabel}
                        title={themeLabel}
                        onClick={() => setTheme(toggleTheme(theme))}
                    >
                        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
                    </button>
                    <a
                        className="shell-icon-button mobile-only"
                        href="/bookmarks"
                        aria-label={messages.shell.bookmarks}
                        title={messages.shell.bookmarks}
                    >
                        <Icon name="bookmark" size={18} />
                    </a>
                    <a
                        className="shell-icon-button mobile-only"
                        href="/search"
                        aria-label={messages.shell.search}
                        title={messages.shell.search}
                    >
                        <Icon name="search" size={18} />
                    </a>
                    <a
                        className="shell-icon-button mobile-only"
                        href="/settings"
                        aria-label={messages.shell.settings}
                        title={messages.shell.settings}
                    >
                        <Icon name="settings" size={18} />
                    </a>
                </div>
            </header>
            <main className={'page' + (className ? ' ' + className : '')} data-scene={scene}>
                {children}
            </main>
        </>
    );
}

export interface PageHeaderProps {
    eyebrow?: string;
    title: string;
    description?: ReactNode;
    actions?: ReactNode;
    /** Story character shown beside the title in the anime looks. */
    character?: CompanionName;
}

export function PageHeader({eyebrow, title, description, actions, character}: PageHeaderProps) {
    return (
        <header className="page-header">
            <div className="page-header-copy">
                {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
                <h1>{title}</h1>
                {description && <p className="page-lead">{description}</p>}
            </div>
            {actions && <div className="page-header-actions">{actions}</div>}
            {character && <CharacterArt name={character} />}
        </header>
    );
}

export interface StateCardProps {
    icon: IconName;
    title?: ReactNode;
    children?: ReactNode;
    role?: 'alert' | 'status';
}

export function StateCard({icon, title, children, role}: StateCardProps) {
    return (
        <section className="state-card" role={role}>
            <span className="icon-tile">
                <Icon name={icon} size={24} />
            </span>
            {title}
            {children}
        </section>
    );
}

export function LoadingState({label}: {label: string}) {
    return (
        <p className="loading-state" role="status">
            <span className="loading-ring" aria-hidden="true" />
            {label}
        </p>
    );
}
