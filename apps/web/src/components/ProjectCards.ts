import {createElement} from 'react';
import type {AuthorProject} from '../learning/projects/author-projects.ts';
import {messages} from '../locales/index.ts';

function projectCard({id, title, description, platforms, links, image}: AuthorProject) {
    return createElement(
        'li',
        {key: id, className: 'card'},
        image && createElement('img', {className: 'project-image', src: image.src, alt: image.alt, loading: 'lazy'}),
        createElement('h2', null, title),
        description && createElement('p', null, description),
        platforms?.length ? createElement('p', null, messages.projects.platforms(platforms.join(', '))) : null,
        links?.map(link =>
            createElement(
                'a',
                {
                    key: link.href,
                    href: link.href,
                    rel: 'noreferrer',
                    'aria-label': messages.projects.openNamed(title, link.label),
                },
                link.label,
            ),
        ),
    );
}

export function ProjectCards({projects}: {projects: readonly AuthorProject[]}) {
    return createElement('ul', {className: 'card-grid'}, projects.map(projectCard));
}
