import type {messages} from '../locales/index.ts';
import support from '../../public/support.json' with {type: 'json'};

/**
 * The Donatello page. The address lives in public/support.json: ASP.NET and the static build read the same file.
 * While it is empty there is no /support page, footer link or sitemap entry.
 */
export const supportUrl: string = support.url;

/** Where a learner reports a mistake: the public issue tracker, which needs a GitHub account. */
export const issuesUrl = 'https://github.com/denisPavlenko7610/RDLearn/issues';

export interface SiteLink {
    label: keyof typeof messages.footer.links;
    /** Leave empty until the page or account exists: the footer hides such links. */
    href: string;
}

export const siteLinks: readonly SiteLink[] = [
    {label: 'learning', href: '/learn'},
    {label: 'playground', href: '/playground'},
    {label: 'knowledge', href: ''},
    {label: 'projects', href: '/projects'},
    {label: 'about', href: '/about'},
    {label: 'support', href: supportUrl && '/support'},
    {label: 'privacy', href: '/privacy'},
    {label: 'licenses', href: '/licenses'},
    {label: 'whatsNew', href: '/whats-new'},
    {label: 'youtube', href: 'https://www.youtube.com/@rdragon587'},
    {label: 'discord', href: ''},
];
