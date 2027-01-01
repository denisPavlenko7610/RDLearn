import type {messages} from '../locales/index.ts';

declare const __SUPPORT_URL__: string | undefined;
declare const __KNOWLEDGE_URL__: string | undefined;

/**
 * The Donatello page. Vite reads the address from public/support.json, which ASP.NET also serves.
 * While it is empty there is no /support page, footer link or sitemap entry.
 */
export const supportUrl: string = typeof __SUPPORT_URL__ === 'string' ? __SUPPORT_URL__ : '';
export const knowledgeUrl: string = typeof __KNOWLEDGE_URL__ === 'string' ? __KNOWLEDGE_URL__ : '';

/** Where a learner reports a mistake: the public issue tracker, which needs a GitHub account. */
export const issuesUrl = 'https://github.com/denisPavlenko7610/RDLearn/issues';

export interface SiteLink {
    label: keyof typeof messages.footer.links;
    /** Leave empty until the page has public content or an account exists: the footer hides such links. */
    href: string;
}

export const siteLinks: readonly SiteLink[] = [
    {label: 'learning', href: '/learn'},
    {label: 'playground', href: '/playground'},
    {label: 'knowledge', href: knowledgeUrl},
    {label: 'projects', href: '/projects'},
    {label: 'about', href: '/about'},
    {label: 'support', href: supportUrl && '/support'},
    {label: 'privacy', href: '/privacy'},
    {label: 'licenses', href: '/licenses'},
    {label: 'whatsNew', href: '/whats-new'},
    {label: 'youtube', href: 'https://www.youtube.com/@rdragon587'},
    {label: 'discord', href: ''},
];
