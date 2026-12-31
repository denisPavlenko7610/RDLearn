import {lazy, Suspense, useEffect, useReducer, useState, type ReactNode} from 'react';
import {supportUrl} from '../../app/site-links.ts';
import {trackActivity} from '../../learning/journey/study-pause';
import {
    continueTalk,
    hasCompanion,
    readTalkPositions,
    startTalk,
    takeReturn,
} from '../../learning/story/companion-talk';
import {useActiveCoursePath} from '../../learning/courses/useActiveCoursePath';
import {KnownOffer} from '../../learning/journey/KnownOffer';
import {messages} from '../../locales/index.ts';
import {useCharactersVisible} from '../companions/CharacterArt';
import {CompanionContext} from '../companions/companion-context';
import {Footer} from './Footer';
import {Icon, type IconName} from '../Icon';
import '../../styles/shell.css';

/** The lines of the whole crew are large, so they do not hold back the first screen. */
const Companion = lazy(() => import('../companions/Companion').then(m => ({default: m.Companion})));

interface NavItem {
    href: string;
    label: string;
    icon: IconName;
    desktopOnly?: boolean;
    /** When the item is current; without it only its own page counts. */
    matches?: (path: string) => boolean;
}

/** A lesson, a task or a check: the learner is studying, not choosing a course. */
const studyPath = /^\/(practice|check)\/|^\/learn\/[^/]+\//;
const coursePagePath = /^\/learn\/[^/]+$/;

function getLearningItems(coursePath: string): NavItem[] {
    return [
        {href: '/', label: messages.shell.overview, icon: 'home'},
        {
            href: coursePath,
            label: messages.shell.learning,
            icon: 'book',
            // Until the course is known the address is the catalog, which has its own item.
            matches: path => studyPath.test(path) || (path === coursePath && coursePagePath.test(path)),
        },
        {
            href: '/learn',
            label: messages.shell.map,
            icon: 'map',
            matches: path =>
                path === '/learn' ||
                path.startsWith('/directions/') || path.startsWith('/courses/') ||
                (coursePagePath.test(path) && path !== coursePath),
        },
        {href: '/playground', label: messages.shell.playground, icon: 'terminal'},
        {href: '/projects', label: messages.footer.links.projects, icon: 'code', desktopOnly: true},
    ];
}

const personalItems: NavItem[] = [
    {href: '/progress', label: messages.shell.progress, icon: 'chart'},
    {href: '/bookmarks', label: messages.shell.bookmarks, icon: 'bookmark', desktopOnly: true},
    {href: '/settings', label: messages.shell.settings, icon: 'settings', desktopOnly: true},
];

/** Kept off the study screens; on phones the footer link is enough. */
const supportItem: NavItem = {href: '/support', label: messages.shell.support, icon: 'heart', desktopOnly: true};

function isCurrent({href, matches}: NavItem, path: string): boolean {
    return matches ? matches(path) : path === href;
}

function NavGroup({title, items, path}: {title: string; items: NavItem[]; path: string}) {
    return (
        <div className="shell-nav-group">
            <p className="shell-nav-title">{title}</p>
            {items.map(item => {
                const current = isCurrent(item, path);
                return (
                    <a
                        key={item.label}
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

interface AppShellProps {
    path: string;
    /** The next page is on its way. */
    moving: boolean;
    children: ReactNode;
}

export function AppShell({path, moving, children}: AppShellProps) {
    const [talk, dispatchTalk] = useReducer(continueTalk, path, initialPath =>
        startTalk(initialPath, readTalkPositions()),
    );
    // The shell outlives the page, so the talk starts over here rather than by remounting.
    const [talkPath, setTalkPath] = useState(path);
    if (talkPath !== path) {
        setTalkPath(path);
        dispatchTalk({type: 'move', path});
    }
    const charactersVisible = useCharactersVisible();
    const coursePath = useActiveCoursePath(path);
    useEffect(() => trackActivity(), [path]);
    useEffect(() => {
        if (hasCompanion(path) && takeReturn()) dispatchTalk({type: 'react', event: 'returned'});
    }, [path]);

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
                    <NavGroup title={messages.shell.learningGroup} items={getLearningItems(coursePath)} path={path} />
                    <NavGroup
                        title={messages.shell.personalGroup}
                        items={supportUrl && !hasCompanion(path) ? [...personalItems, supportItem] : personalItems}
                        path={path}
                    />
                </nav>
                {charactersVisible && (path === '/playground' || talk.lessonResolved) && (
                    <Suspense fallback={null}>
                        <Companion key={path} talk={talk} studying={hasCompanion(path)} />
                    </Suspense>
                )}
            </aside>
            <div className="shell-body" aria-busy={moving || undefined}>
                {moving && <div className="shell-progress" />}
                <CompanionContext value={dispatchTalk}>{children}</CompanionContext>
                <Footer />
            </div>
            <KnownOffer quiet={hasCompanion(path) || path.startsWith('/check/')} />
        </div>
    );
}
