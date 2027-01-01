import type {IconName} from '../Icon';
import {messages} from '../../locales/index.ts';

export interface NavItem {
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

export function getLearningItems(coursePath: string, knowledgeHref = ''): NavItem[] {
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
                path.startsWith('/directions/') ||
                path.startsWith('/courses/') ||
                (coursePagePath.test(path) && path !== coursePath),
        },
        {href: '/search', label: messages.shell.search, icon: 'search', desktopOnly: true},
        ...(knowledgeHref
            ? [
                  {
                      href: knowledgeHref,
                      label: messages.footer.links.knowledge,
                      icon: 'book' as const,
                      desktopOnly: true,
                      matches: (path: string) => path === knowledgeHref || path.startsWith(`${knowledgeHref}/`),
                  },
              ]
            : []),
        {href: '/playground', label: messages.shell.playground, icon: 'terminal'},
        {href: '/projects', label: messages.footer.links.projects, icon: 'code', desktopOnly: true},
    ];
}

export const personalItems: NavItem[] = [
    {href: '/progress', label: messages.shell.progress, icon: 'chart'},
    {href: '/bookmarks', label: messages.shell.bookmarks, icon: 'bookmark', desktopOnly: true},
    {href: '/settings', label: messages.shell.settings, icon: 'settings', desktopOnly: true},
];

export function isCurrent({href, matches}: NavItem, path: string): boolean {
    return matches ? matches(path) : path === href;
}
