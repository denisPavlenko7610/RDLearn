import remarkParse from 'remark-parse';
import {unified} from 'unified';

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

export function getMarkdownHeadings(markdown: string): MarkdownHeading[] {
    const tree = unified().use(remarkParse).parse(markdown) as unknown as MarkdownNode;
    const headings: MarkdownHeading[] = [];
    const used = new Set<string>();
    const visit = (node: MarkdownNode) => {
        if (node.type === 'heading' && node.depth) {
            const text = getMarkdownText(node);
            headings.push({id: uniqueSlug(headingSlug(text), used), text, depth: node.depth});
        }

        node.children?.forEach(visit);
    };

    visit(tree);
    return headings;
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
