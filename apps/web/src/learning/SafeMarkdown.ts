import {createElement} from 'react';
import rehypeHighlight from 'rehype-highlight';
import Markdown, {defaultUrlTransform} from 'react-markdown';
import {rehypeHeadingAnchors} from './heading-anchors.ts';

export function SafeMarkdown({children}: {children: string}) {
    return createElement(
        Markdown,
        {skipHtml: true, urlTransform: defaultUrlTransform, rehypePlugins: [rehypeHighlight, rehypeHeadingAnchors]},
        children,
    );
}
