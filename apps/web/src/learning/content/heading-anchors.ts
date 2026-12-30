import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {pieceId, splitLesson} from './lesson-pieces.ts';

interface MarkdownNode {
    type: string;
    tagName?: string;
    value?: string;
    alt?: string;
    depth?: number;
    properties?: Record<string, unknown>;
    children?: MarkdownNode[];
}

export interface MarkdownHeading {
    id: string;
    text: string;
    depth: number;
    /** The heading stands inside a quote or a list and does not start a lesson section. */
    nested?: true;
}

function getText(node: MarkdownNode): string {
    if (node.type === 'text') return node.value ?? '';
    if (node.type === 'element' && node.tagName === 'img') return String(node.properties?.alt ?? '');
    if (node.type === 'element' && node.tagName === 'br') return ' ';
    return (node.children ?? []).map(getText).join('');
}

function headingSlug(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}\p{M}_\s-]/gu, '')
        .replace(/\s/g, '-');
}

function uniqueSlug(base: string, used: Set<string>): string {
    const slug = base || 'section';
    let candidate = slug;
    let suffix = 0;

    while (used.has(candidate)) {
        suffix += 1;
        candidate = `${slug}-${suffix}`;
    }

    used.add(candidate);
    return candidate;
}

function getMarkdownText(node: MarkdownNode): string {
    if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? '';
    if (node.type === 'image' || node.type === 'imageReference') return node.alt ?? '';
    if (node.type === 'break') return ' ';
    return (node.children ?? []).map(getMarkdownText).join('');
}

function parseMarkdown(markdown: string): MarkdownNode {
    return unified().use(remarkParse).use(remarkGfm, {singleTilde: false}).parse(markdown) as unknown as MarkdownNode;
}

function collectHeadings(tree: MarkdownNode): Map<MarkdownNode, MarkdownHeading> {
    const headings = new Map<MarkdownNode, MarkdownHeading>();
    const used = new Set<string>();
    const visit = (node: MarkdownNode) => {
        if (node.type === 'heading' && node.depth) {
            const text = getMarkdownText(node);
            const heading: MarkdownHeading = {id: uniqueSlug(headingSlug(text), used), text, depth: node.depth};
            headings.set(node, tree.children?.includes(node) ? heading : {...heading, nested: true});
        }

        node.children?.forEach(visit);
    };

    visit(tree);
    return headings;
}

export function getMarkdownHeadings(markdown: string): MarkdownHeading[] {
    return [...collectHeadings(parseMarkdown(markdown)).values()];
}

export interface LessonChapterOutline {
    id: string;
    title: string;
    /** Ids of the headings inside every step of the chapter. */
    pieces: {id: string; headingIds: string[]}[];
}

/** The chapters and steps of a lesson, the same as SafeMarkdown renders them. */
export function getLessonOutline(markdown: string): LessonChapterOutline[] {
    const tree = parseMarkdown(markdown);
    const headings = collectHeadings(tree);
    const findHeadings = (node: MarkdownNode): string[] => [
        ...(headings.has(node) ? [headings.get(node)!.id] : []),
        ...(node.children ?? []).flatMap(findHeadings),
    ];
    return splitLesson(tree.children ?? []).map(pieces => {
        const {id, text} = headings.get(pieces[0][0])!;
        return {
            id,
            title: text,
            pieces: pieces.map((nodes, index) => ({
                id: pieceId(id, index + 1),
                headingIds: nodes.flatMap(findHeadings),
            })),
        };
    });
}

export function rehypeHeadingAnchors() {
    return (tree: MarkdownNode) => {
        const used = new Set<string>();
        const visit = (node: MarkdownNode) => {
            if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
                const id = node.properties?.id;
                if (typeof id === 'string' && id) {
                    used.add(id);
                } else {
                    node.properties = {...node.properties, id: uniqueSlug(headingSlug(getText(node)), used)};
                }
            }

            node.children?.forEach(visit);
        };

        visit(tree);
    };
}

/** remark puts the marks of a code block on the code inside `pre`. */
function takePiece(node: MarkdownNode): unknown {
    const owner = node.tagName === 'pre' ? node.children?.[0] : node;
    const piece = owner?.properties?.dataPiece;
    delete owner?.properties?.dataPiece;
    return piece;
}

/** Puts the later steps of a section into elements of their own. */
function wrapPieces(section: MarkdownNode) {
    const chapterId = String(section.properties?.dataStep);
    const children: MarkdownNode[] = [];
    let opened: unknown;
    for (const node of section.children ?? []) {
        const piece = node.type === 'element' ? takePiece(node) : opened;
        if (piece !== opened) {
            opened = piece;
            const id = pieceId(chapterId, Number(piece));
            children.push({
                type: 'element',
                tagName: 'div',
                properties: {id, dataPiece: id, tabIndex: -1},
                children: [],
            });
        }
        (opened ? children.at(-1)!.children! : children).push(node);
    }
    section.children = children;
}

/**
 * Wraps every top-level `##` section, so a lesson can hide the ones that are not open yet. Needs the anchors and the
 * marks of remarkLessonPieces.
 */
export function rehypeLessonSections() {
    return (tree: MarkdownNode) => {
        const children: MarkdownNode[] = [];
        let section: MarkdownNode | undefined;
        for (const node of tree.children ?? []) {
            if (node.type === 'element' && node.tagName === 'h2') {
                section = {
                    type: 'element',
                    tagName: 'section',
                    properties: {dataStep: node.properties?.id},
                    children: [],
                };
                children.push(section);
                // The heading receives focus when its step opens.
                node.properties = {...node.properties, tabIndex: -1};
            }
            (section?.children ?? children).push(node);
        }
        for (const node of children) if (node.tagName === 'section') wrapPieces(node);
        tree.children = children;
    };
}
