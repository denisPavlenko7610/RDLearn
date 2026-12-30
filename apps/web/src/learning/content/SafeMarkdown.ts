import {createElement} from 'react';
import remarkGfm from 'remark-gfm';
import Markdown, {defaultUrlTransform, type Components} from 'react-markdown';
import {rehypeCodeColors} from './code-colors.ts';
import {remarkLessonPieces} from './lesson-pieces.ts';
import {remarkProjectFiles} from '../lessons/activities/project-files.ts';
import {remarkRequests} from '../lessons/activities/requests.ts';
import {rehypeHeadingAnchors, rehypeLessonSections} from './heading-anchors.ts';

interface SafeMarkdownProps {
    children: string;
    components?: Components;
    /** Wrap `##` sections in elements with `data-step` and their later steps in elements with `data-piece`. */
    sections?: boolean;
}

export function SafeMarkdown({children, components, sections = false}: SafeMarkdownProps) {
    return createElement(
        Markdown,
        {
            skipHtml: true,
            urlTransform: defaultUrlTransform,
            // A single tilde stays text: it is ordinary prose, not strikethrough.
            remarkPlugins: [
                [remarkGfm, {singleTilde: false}],
                remarkRequests,
                remarkProjectFiles,
                ...(sections ? [remarkLessonPieces] : []),
            ],
            rehypePlugins: [rehypeCodeColors, rehypeHeadingAnchors, ...(sections ? [rehypeLessonSections] : [])],
            components,
        },
        children,
    );
}
