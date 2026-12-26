import {createElement} from 'react';
import {messages} from '../../locales/index.ts';
import {siteLinks, type SiteLink} from '../../app/site-links.ts';

export function Footer({links = siteLinks}: {links?: readonly SiteLink[]}) {
    const filled = links.filter(link => link.href.trim() !== '');
    if (filled.length === 0) return null;

    return createElement(
        'footer',
        {className: 'shell-footer'},
        createElement(
            'nav',
            {'aria-label': messages.footer.navigation},
            filled.map(link =>
                createElement('a', {key: link.label, href: link.href}, messages.footer.links[link.label]),
            ),
        ),
    );
}
