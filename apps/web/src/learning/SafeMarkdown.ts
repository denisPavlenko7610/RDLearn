import {createElement} from 'react';
import rehypeHighlight from 'rehype-highlight';
import Markdown, {defaultUrlTransform, type Components} from 'react-markdown';
import {rehypeHeadingAnchors, rehypeLessonSections} from './heading-anchors.ts';

interface SafeMarkdownProps {
    children: string;
    components?: Components;
    /** Wrap `##` sections in elements with `data-step`. */
    sections?: boolean;
}

export function SafeMarkdown({children, components, sections = false}: SafeMarkdownProps) {
    return createElement(
        Markdown,
        {
            skipHtml: true,
            urlTransform: defaultUrlTransform,
            rehypePlugins: [
                [rehypeHighlight, {plainText: ['text', 'quiz', 'predict', 'order', 'fill', 'bug', 'pairs', 'talk']}],
                rehypeHeadingAnchors,
                ...(sections ? [rehypeLessonSections] : []),
            ],
            components,
        },
        children,
    );
}
