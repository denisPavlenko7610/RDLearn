import {getMarkdownHeadings, type MarkdownHeading} from '../content/heading-anchors.ts';

export interface ArticleOutlineItem extends MarkdownHeading {
    children: ArticleOutlineItem[];
}

export function articleBodyMarkdown(markdown: string, title: string): string {
    const body: string[] = [];
    let omittedSectionDepth = 0;

    for (const line of markdown.split(/\r?\n/)) {
        const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
        const depth = heading?.[1].length ?? 0;
        if (omittedSectionDepth > 0) {
            if (depth === 0 || depth > omittedSectionDepth) continue;
            omittedSectionDepth = 0;
        }

        if (heading) {
            const text = heading[2].trim();
            if (depth === 1 && text === title.trim()) continue;
            if (/^(?:version|\u0432\u0435\u0440\u0441\u0438\u044f|sources|\u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a\u0438)$/i.test(text)) {
                omittedSectionDepth = depth;
                continue;
            }
        }
        body.push(line);
    }

    return body
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export function articleOutline(markdown: string): ArticleOutlineItem[] {
    const headings = getMarkdownHeadings(markdown).filter(({depth, text}) => depth > 1 && text.trim());
    const root: ArticleOutlineItem[] = [];
    const parents: ArticleOutlineItem[] = [];

    for (const heading of headings) {
        const item: ArticleOutlineItem = {...heading, children: []};
        while (parents.length > 0 && parents.at(-1)!.depth >= item.depth) parents.pop();
        const parent = parents.at(-1);
        if (parent) parent.children.push(item);
        else root.push(item);
        parents.push(item);
    }

    return root;
}
