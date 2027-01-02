import {lazy, Suspense, useEffect, useReducer, useState, type ReactNode} from 'react';
import {knowledgeUrl, supportUrl} from '../../app/site-links.ts';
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
import {Icon} from '../Icon';
import {getLearningItems, isCurrent, personalItems, type NavItem} from './navigation';
import '../../styles/shell.css';

/** The lines of the whole crew are large, so they do not hold back the first screen. */
const Companion = lazy(() => import('../companions/Companion').then(m => ({default: m.Companion})));

/** Kept off the study screens; on phones the footer link is enough. */
const supportItem: NavItem = {href: '/support', label: messages.shell.support, icon: 'heart', desktopOnly: true};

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
                        tabIndex={0}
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
                    <NavGroup
                        title={messages.shell.learningGroup}
                        items={getLearningItems(coursePath, knowledgeUrl)}
                        path={path}
                    />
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
