import type {messages} from '../locales/index.ts';

export interface SiteLink {
    label: keyof typeof messages.footer.links;
    /** Leave empty until the page or account exists: the footer hides such links. */
    href: string;
}

export const siteLinks: readonly SiteLink[] = [
    {label: 'learning', href: '/learn'},
    {label: 'practice', href: '/practice'},
    {label: 'knowledge', href: ''},
    {label: 'projects', href: '/projects'},
    {label: 'about', href: '/about'},
    {label: 'privacy', href: '/privacy'},
    {label: 'licenses', href: '/licenses'},
    {label: 'youtube', href: ''},
    {label: 'discord', href: ''},
];
