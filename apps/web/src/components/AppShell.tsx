import type {ReactNode} from 'react';
import {messages} from '../locales/index.ts';
import {Footer} from './Footer';
import {Icon, type IconName} from './Icon';
import '../shell.css';

interface NavItem {
    href: string;
    label: string;
    icon: IconName;
    desktopOnly?: boolean;
}

const learningItems: NavItem[] = [
    {href: '/', label: messages.shell.overview, icon: 'home'},
    {href: '/learn', label: messages.shell.learning, icon: 'book'},
    {href: '/practice', label: messages.shell.practice, icon: 'code'},
    {href: '/playground', label: messages.shell.playground, icon: 'terminal', desktopOnly: true},
];

const personalItems: NavItem[] = [
    {href: '/progress', label: messages.shell.progress, icon: 'chart'},
    {href: '/bookmarks', label: messages.shell.bookmarks, icon: 'bookmark'},
    {href: '/settings', label: messages.shell.settings, icon: 'settings', desktopOnly: true},
];

function isCurrentSection(href: string, path: string): boolean {
    return href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
}

function NavGroup({title, items, path}: {title: string; items: NavItem[]; path: string}) {
    return (
        <div className="shell-nav-group">
            <p className="shell-nav-title">{title}</p>
            {items.map(item => {
                const current = isCurrentSection(item.href, path);
                return (
                    <a
                        key={item.href}
                        href={item.href}
                        className={'shell-nav-item' + (item.desktopOnly ? ' desktop-only' : '')}
                        aria-current={current ? (path === item.href ? 'page' : 'true') : undefined}
                    >
                        <Icon name={item.icon} />
                        <span>{item.label}</span>
                    </a>
                );
            })}
        </div>
    );
}

export function AppShell({path, children}: {path: string; children: ReactNode}) {
    return (
        <div className="shell">
            <aside className="shell-sidebar">
                <a className="shell-brand" href="/">
                    <span className="shell-brand-mark" aria-hidden="true">
                        ✦
                    </span>
                    <span>
                        RD<span className="shell-brand-accent">Learn</span>
                    </span>
                </a>
                <nav className="shell-nav" aria-label={messages.shell.mainNavigation}>
                    <NavGroup title={messages.shell.learningGroup} items={learningItems} path={path} />
                    <NavGroup title={messages.shell.personalGroup} items={personalItems} path={path} />
                </nav>
                <p className="shell-note">
                    <strong>{messages.shell.noteTitle}</strong>
                    {messages.shell.noteText}
                </p>
            </aside>
            <div className="shell-body">
                {children}
                <Footer />
            </div>
        </div>
    );
}
