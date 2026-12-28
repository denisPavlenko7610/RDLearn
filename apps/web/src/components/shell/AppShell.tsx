import {useEffect, useReducer, type ReactNode} from 'react';
import {supportUrl} from '../../app/site-links.ts';
import {trackActivity} from '../../learning/journey/study-pause';
import {continueTalk, hasCompanion, readTalkPositions, startTalk, takeReturn} from '../../learning/story/companion-talk';
import {useActiveCoursePath} from '../../learning/courses/useActiveCoursePath';
import {messages} from '../../locales/index.ts';
import {useCharactersVisible} from '../companions/CharacterArt';
import {Companion} from '../companions/Companion';
import {CompanionContext} from '../companions/companion-context';
import {Footer} from './Footer';
import {Icon, type IconName} from '../Icon';
import '../../styles/shell.css';

interface NavItem {
    href: string;
    label: string;
    icon: IconName;
    desktopOnly?: boolean;
    /** Paths under which the item is current; without them only its own page counts. */
    sections?: readonly string[];
}

function getLearningItems(coursePath: string): NavItem[] {
    return [
        {href: '/', label: messages.shell.overview, icon: 'home'},
        {
            href: coursePath,
            label: messages.shell.learning,
            icon: 'book',
            sections: ['/learn/', '/practice/', '/check/'],
        },
        {href: '/learn', label: messages.shell.map, icon: 'map'},
        {href: '/playground', label: messages.shell.playground, icon: 'terminal'},
    ];
}

const personalItems: NavItem[] = [
    {href: '/progress', label: messages.shell.progress, icon: 'chart'},
    {href: '/bookmarks', label: messages.shell.bookmarks, icon: 'bookmark', desktopOnly: true},
    {href: '/settings', label: messages.shell.settings, icon: 'settings', desktopOnly: true},
];

/** Kept off the study screens; on phones the footer link is enough. */
const supportItem: NavItem = {href: '/support', label: messages.shell.support, icon: 'heart', desktopOnly: true};

function isCurrent({href, sections}: NavItem, path: string): boolean {
    return sections ? sections.some(section => path.startsWith(section)) : path === href;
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

export function AppShell({path, children}: {path: string; children: ReactNode}) {
    const [talk, dispatchTalk] = useReducer(continueTalk, path, initialPath =>
        startTalk(initialPath, readTalkPositions()),
    );
    const charactersVisible = useCharactersVisible();
    const coursePath = useActiveCoursePath();
    useEffect(trackActivity, []);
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
                {charactersVisible && hasCompanion(path) && (path === '/playground' || talk.lessonResolved) && (
                    <Companion talk={talk} />
                )}
            </aside>
            <div className="shell-body">
                <CompanionContext value={dispatchTalk}>{children}</CompanionContext>
                <Footer />
            </div>
        </div>
    );
}
