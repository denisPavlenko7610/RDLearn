import {createElement} from 'react';
import rehypeHighlight from 'rehype-highlight';
import Markdown, {defaultUrlTransform, type Components} from 'react-markdown';
import {rehypeHeadingAnchors} from './heading-anchors.ts';

export function SafeMarkdown({children, components}: {children: string; components?: Components}) {
    return createElement(
        Markdown,
        {
            skipHtml: true,
            urlTransform: defaultUrlTransform,
            rehypePlugins: [[rehypeHighlight, {plainText: ['text', 'quiz']}], rehypeHeadingAnchors],
            components,
        },
        children,
    );
}
