import {createElement, type ReactElement} from 'react';
import {messages} from '../../locales/index.ts';
import {getMarkdownHeadings, type MarkdownHeading} from '../content/heading-anchors.ts';

interface TableOfContentsItem extends MarkdownHeading {
    children: TableOfContentsItem[];
}

function createTableOfContents(items: TableOfContentsItem[]): ReactElement {
    return createElement(
        'ul',
        null,
        ...items.map(item =>
            createElement(
                'li',
                {key: item.id},
                createElement('a', {href: '#' + item.id}, item.text),
                item.children.length > 0 ? createTableOfContents(item.children) : null,
            ),
        ),
    );
}

export function LessonTableOfContents({markdown}: {markdown: string}) {
    const headings = getMarkdownHeadings(markdown).filter(heading => heading.depth > 1 && heading.text.trim());
    if (headings.length === 0) return null;

    const root: TableOfContentsItem[] = [];
    const parents: TableOfContentsItem[] = [];
    for (const heading of headings) {
        const item: TableOfContentsItem = {...heading, children: []};
        while (parents.length > 0 && parents.at(-1)!.depth >= item.depth) parents.pop();
        const parent = parents.at(-1);
        if (parent) parent.children.push(item);
        else root.push(item);
        parents.push(item);
    }

    return createElement(
        'nav',
        {'aria-label': messages.lesson.contents, className: 'lesson-toc'},
        createElement('h2', null, messages.lesson.contents),
        createTableOfContents(root),
    );
}
