import type {messages} from './locales/index.ts';

export interface SiteLink {
    label: keyof typeof messages.footer.links;
    /** Leave empty until the page or account exists: the footer hides such links. */
    href: string;
}

export const siteLinks: readonly SiteLink[] = [
    {label: 'learning', href: '/learn'},
    {label: 'practice', href: '/practice'},
    {label: 'knowledge', href: ''},
    {label: 'projects', href: ''},
    {label: 'about', href: ''},
    {label: 'privacy', href: ''},
    {label: 'licenses', href: ''},
    {label: 'youtube', href: ''},
    {label: 'discord', href: ''},
];
