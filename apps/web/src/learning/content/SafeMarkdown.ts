import {createElement} from 'react';
import {common} from 'lowlight';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import Markdown, {defaultUrlTransform, type Components} from 'react-markdown';
import {gdscript} from './gdscript.ts';
import {htmlWithServer} from './html-with-server.ts';
import {visualKinds} from '../visual/kinds.ts';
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
            rehypePlugins: [
                [
                    rehypeHighlight,
                    {
                        languages: {...common, gdscript, xml: htmlWithServer},
                        aliases: {
                            csharp: ['aspnet'],
                            python: ['fastapi', 'pandas'],
                            sql: ['postgres'],
                            xml: ['vue'],
                            typescript: ['react', 'angular', 'playwright'],
                        },
                        plainText: [
                            'text',
                            'quiz',
                            'predict',
                            'order',
                            'fill',
                            'bug',
                            'pairs',
                            'talk',
                            'compare',
                            'work',
                            ...visualKinds,
                        ],
                    },
                ],
                rehypeHeadingAnchors,
                ...(sections ? [rehypeLessonSections] : []),
            ],
            components,
        },
        children,
    );
}
